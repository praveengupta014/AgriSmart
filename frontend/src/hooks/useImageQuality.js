// Image-quality check before diagnosis (blueprint §07: "Image Validation").
// Measures brightness, sharpness (Laplacian variance) and green-ness to catch dark, blurry or non-leaf photos.

export async function checkImageQuality(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = url
    })
    const W = 224, H = Math.round((224 * img.height) / img.width) || 224
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, W, H)
    const { data } = ctx.getImageData(0, 0, W, H)

    const gray = new Float32Array(W * H)
    let sum = 0, plantish = 0
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const y = 0.299 * r + 0.587 * g + 0.114 * b
      gray[p] = y
      sum += y
      // green, yellow or brown leaf tissue
      if ((g > b && g >= r * 0.75) || (r > b * 1.2 && g > b)) plantish++
    }
    const brightness = sum / gray.length

    let lapSum = 0, lapSq = 0, n = 0
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x
        const l = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - W] - gray[i + W]
        lapSum += l
        lapSq += l * l
        n++
      }
    }
    const sharpness = lapSq / n - (lapSum / n) ** 2
    const leafRatio = plantish / gray.length

    const issues = []
    if (brightness < 55) issues.push({ en: 'Photo is too dark', hi: 'फ़ोटो बहुत अंधेरी है' })
    if (brightness > 225) issues.push({ en: 'Photo is overexposed', hi: 'फ़ोटो में बहुत ज़्यादा रोशनी है' })
    if (sharpness < 60) issues.push({ en: 'Photo looks blurry', hi: 'फ़ोटो धुंधली लग रही है' })
    if (leafRatio < 0.25) issues.push({ en: 'Leaf not clearly visible', hi: 'पत्ता साफ़ नहीं दिख रहा' })

    return {
      ok: issues.length === 0,
      brightness: Math.round(brightness),
      sharpness: Math.round(sharpness),
      leafRatio: Number(leafRatio.toFixed(2)),
      issues,
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
