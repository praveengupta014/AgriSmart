"""Fine-tune EfficientNet-B0 for leaf disease classification (blueprint Model 1).

    pip install -r requirements-train.txt
    python training/train_disease.py --data datasets/plantvillage --epochs 8

Expects an ImageFolder layout: one sub-folder per class (PlantVillage names such as
Tomato___Early_blight) plus an `unknown/` folder of non-leaf / other photos.

Two stages: train the new head with the backbone frozen, then unfreeze and fine-tune at a low
learning rate. Afterwards a temperature is fitted on the validation set so the confidence
the app shows (and the 0.60 "not sure" cut-off) means something.

Writes models/disease_effnet_b0.pt, models/disease_labels.json, models/disease_metrics.json.
On AWS, run the same script as a SageMaker training job (see infrastructure/aws/README.md).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import torch
from torch import nn
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms
from torchvision.models import EfficientNet_B0_Weights, efficientnet_b0

ROOT = Path(__file__).resolve().parent.parent
MEAN, STD = [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]


def loaders(data: Path, batch: int, val_frac: float, seed: int):
    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(224, scale=(0.6, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(20),
        # Field photos: uneven sunlight, shadows, phone cameras.
        transforms.ColorJitter(0.35, 0.35, 0.25, 0.03),
        transforms.RandomApply([transforms.GaussianBlur(5)], p=0.2),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize(256), transforms.CenterCrop(224),
        transforms.ToTensor(), transforms.Normalize(MEAN, STD),
    ])
    full_train = datasets.ImageFolder(data, transform=train_tf)
    full_eval = datasets.ImageFolder(data, transform=eval_tf)

    # Stratified split per class.
    g = torch.Generator().manual_seed(seed)
    by_class: dict[int, list[int]] = {}
    for i, (_, c) in enumerate(full_train.samples):
        by_class.setdefault(c, []).append(i)
    tr_idx, va_idx = [], []
    for idx in by_class.values():
        perm = [idx[j] for j in torch.randperm(len(idx), generator=g)]
        n_val = max(1, int(len(perm) * val_frac))
        va_idx += perm[:n_val]
        tr_idx += perm[n_val:]

    kw = dict(batch_size=batch, num_workers=4, pin_memory=torch.cuda.is_available())
    return (DataLoader(Subset(full_train, tr_idx), shuffle=True, **kw),
            DataLoader(Subset(full_eval, va_idx), shuffle=False, **kw),
            full_train.classes)


def run_epoch(model, loader, device, opt=None, crit=None):
    train = opt is not None
    model.train(train)
    total, correct, loss_sum = 0, 0, 0.0
    with torch.set_grad_enabled(train):
        for x, y in loader:
            x, y = x.to(device), y.to(device)
            out = model(x)
            loss = crit(out, y)
            if train:
                opt.zero_grad()
                loss.backward()
                opt.step()
            loss_sum += loss.item() * len(y)
            correct += (out.argmax(1) == y).sum().item()
            total += len(y)
    return loss_sum / total, correct / total


@torch.no_grad()
def collect_logits(model, loader, device):
    model.eval()
    logits, labels = [], []
    for x, y in loader:
        logits.append(model(x.to(device)).cpu())
        labels.append(y)
    return torch.cat(logits), torch.cat(labels)


def fit_temperature(logits, labels) -> float:
    t = torch.ones(1, requires_grad=True)
    opt = torch.optim.LBFGS([t], lr=0.05, max_iter=200)
    nll = nn.CrossEntropyLoss()

    def step():
        opt.zero_grad()
        loss = nll(logits / t.clamp(min=0.05), labels)
        loss.backward()
        return loss
    opt.step(step)
    return float(t.clamp(min=0.05).item())


def macro_f1(pred, labels, n):
    f1s = []
    for c in range(n):
        tp = ((pred == c) & (labels == c)).sum().item()
        fp = ((pred == c) & (labels != c)).sum().item()
        fn = ((pred != c) & (labels == c)).sum().item()
        f1s.append(0.0 if tp == 0 else 2 * tp / (2 * tp + fp + fn))
    return sum(f1s) / n, f1s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(ROOT / "datasets" / "plantvillage"))
    ap.add_argument("--epochs", type=int, default=8)
    ap.add_argument("--head-epochs", type=int, default=2)
    ap.add_argument("--batch", type=int, default=32)
    ap.add_argument("--val-frac", type=float, default=0.15)
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()

    device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
    train_dl, val_dl, classes = loaders(Path(args.data), args.batch, args.val_frac, args.seed)
    if "unknown" not in classes:
        print("WARNING: no 'unknown' class folder — the model will always name a disease.")
    print(f"{len(classes)} classes, device={device}")

    model = efficientnet_b0(weights=EfficientNet_B0_Weights.IMAGENET1K_V1)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, len(classes))
    model.to(device)
    crit = nn.CrossEntropyLoss(label_smoothing=0.1)

    # Stage 1: head only.
    for p in model.features.parameters():
        p.requires_grad = False
    opt = torch.optim.AdamW(model.classifier.parameters(), lr=1e-3)
    for e in range(args.head_epochs):
        tl, ta = run_epoch(model, train_dl, device, opt, crit)
        vl, va = run_epoch(model, val_dl, device, crit=crit)
        print(f"[head {e+1}] train acc {ta:.3f}  val acc {va:.3f}")

    # Stage 2: full fine-tune.
    for p in model.features.parameters():
        p.requires_grad = True
    opt = torch.optim.AdamW(model.parameters(), lr=1e-4, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=args.epochs)
    best_acc, out = 0.0, ROOT / "models"
    out.mkdir(exist_ok=True)
    for e in range(args.epochs):
        tl, ta = run_epoch(model, train_dl, device, opt, crit)
        vl, va = run_epoch(model, val_dl, device, crit=crit)
        sched.step()
        print(f"[fine {e+1}] train acc {ta:.3f}  val loss {vl:.3f}  val acc {va:.3f}")
        if va > best_acc:
            best_acc = va
            torch.save(model.state_dict(), out / "disease_effnet_b0.pt")

    model.load_state_dict(torch.load(out / "disease_effnet_b0.pt", map_location=device))
    logits, labels = collect_logits(model, val_dl, device)
    temp = fit_temperature(logits, labels)
    f1, per_class = macro_f1(logits.argmax(1), labels, len(classes))

    (out / "disease_labels.json").write_text(json.dumps({"labels": classes, "temperature": temp}, indent=2))
    (out / "disease_metrics.json").write_text(json.dumps({
        "val_accuracy": best_acc, "val_macro_f1": f1, "temperature": temp,
        "per_class_f1": dict(zip(classes, per_class)),
        "note": "Validation split comes from the same source as training. Report field-photo accuracy separately.",
    }, indent=2))
    print(f"Done. val acc {best_acc:.3f}  macro-F1 {f1:.3f}  temperature {temp:.2f}")


if __name__ == "__main__":
    main()
