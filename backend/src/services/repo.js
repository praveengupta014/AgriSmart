// Per-user data access. With MongoDB connected (MONGODB_URI) everything is stored in Atlas;
// without it the in-memory demo store is used. Response shapes are the same either way, so the
// frontend does not care which one is active.
import mongoose from 'mongoose'
import { dbReady } from '../config/db.js'
import { DEMO_USER } from '../middleware/auth.js'
import { DEMO_FARMS, DEMO_SCANS } from '../data/demoData.js'
import { ChatHistory, DiseaseScan, Farm, IrrigationLog, User } from '../models/index.js'
import { userStore } from './store.js'

const IRRIGATION_METHODS = ['flood', 'drip', 'sprinkler', 'furrow']
const userIds = new Map() // auth sub → User._id

async function userId(sub) {
  if (userIds.has(sub)) return userIds.get(sub)
  const res = await User.findOneAndUpdate(
    { cognitoId: sub },
    { $setOnInsert: { cognitoId: sub } },
    { upsert: true, new: true, includeResultMetadata: true },
  )
  const id = res.value._id
  // The shared demo login starts with the same sample farms and scans the in-memory mode shows.
  if (!res.lastErrorObject?.updatedExisting && sub === DEMO_USER.sub) await seedDemo(id)
  userIds.set(sub, id)
  return id
}

async function seedDemo(uid) {
  await Farm.insertMany(DEMO_FARMS.map(({ id: _id, ...f }) => toFarmDoc(uid, f)))
  await DiseaseScan.insertMany(DEMO_SCANS.map(({ id: _id, ...s }) => toScanDoc(uid, s)))
}

const validId = (id) => mongoose.isValidObjectId(id)

// ---- farms ----
function toFarmDoc(uid, f) {
  return {
    userId: uid,
    name: f.name, district: f.district, state: f.state,
    location: { type: 'Point', coordinates: [Number(f.lon) || 0, Number(f.lat) || 0] },
    areaAcres: f.areaAcres, soilType: f.soilType, irrigationSource: f.irrigationSource,
    crops: f.crops ?? [], soil: f.soil ?? {},
  }
}

function fromFarm(d) {
  const [lon, lat] = d.location?.coordinates ?? [0, 0]
  return {
    id: String(d._id), name: d.name, district: d.district ?? '', state: d.state ?? '', lat, lon,
    areaAcres: d.areaAcres ?? 0, soilType: d.soilType, irrigationSource: d.irrigationSource ?? '',
    crops: d.crops ?? [], soil: d.soil ?? {},
  }
}

export async function listFarms(sub) {
  if (!dbReady) return userStore(sub).farms
  const docs = await Farm.find({ userId: await userId(sub) }).sort({ createdAt: 1 }).lean()
  return docs.map(fromFarm)
}

export async function getFarm(sub, id) {
  if (!dbReady) return userStore(sub).farms.find((f) => f.id === id) ?? null
  if (!validId(id)) return null
  const d = await Farm.findOne({ _id: id, userId: await userId(sub) }).lean()
  return d ? fromFarm(d) : null
}

export async function createFarm(sub, farm) {
  if (!dbReady) { userStore(sub).farms.push(farm); return farm }
  const { id: _ignore, ...f } = farm
  return fromFarm((await Farm.create(toFarmDoc(await userId(sub), f))).toObject())
}

export async function updateFarm(sub, id, patch) {
  if (!dbReady) {
    const store = userStore(sub)
    const i = store.farms.findIndex((f) => f.id === id)
    if (i < 0) return null
    store.farms[i] = { ...store.farms[i], ...patch }
    return store.farms[i]
  }
  const current = await getFarm(sub, id)
  if (!current) return null
  const { userId: _u, location: _l, ...rest } = toFarmDoc(null, { ...current, ...patch })
  const d = await Farm.findOneAndUpdate(
    { _id: id, userId: await userId(sub) },
    { $set: { ...rest, location: { type: 'Point', coordinates: [Number(patch.lon ?? current.lon) || 0, Number(patch.lat ?? current.lat) || 0] } } },
    { new: true, runValidators: true },
  ).lean()
  return d ? fromFarm(d) : null
}

export async function deleteFarm(sub, id) {
  if (!dbReady) { const s = userStore(sub); s.farms = s.farms.filter((f) => f.id !== id); return }
  if (validId(id)) await Farm.deleteOne({ _id: id, userId: await userId(sub) })
}

// ---- disease scans ----
function toScanDoc(uid, scan) {
  const { id: _id, createdAt: _c, ...result } = scan
  return {
    userId: uid, crop: scan.crop, s3Key: scan.s3Key, disease: scan.disease ?? null,
    confidence: scan.confidence, uncertain: Boolean(scan.uncertain),
    imageQuality: scan.quality ? { ok: scan.quality.ok, issues: scan.quality.issues } : undefined,
    modelVersion: scan.model, result,
    ...(scan.createdAt ? { createdAt: new Date(scan.createdAt) } : {}),
  }
}

const fromScan = (d) => ({ ...(d.result ?? {}), id: String(d._id), crop: d.crop, s3Key: d.s3Key, createdAt: d.createdAt?.toISOString?.() ?? d.createdAt })

export async function addScan(sub, scan) {
  if (!dbReady) { userStore(sub).scans.unshift(scan); return scan }
  return fromScan((await DiseaseScan.create(toScanDoc(await userId(sub), scan))).toObject())
}

export async function listScans(sub, limit = 50) {
  if (!dbReady) return userStore(sub).scans.slice(0, limit)
  const docs = await DiseaseScan.find({ userId: await userId(sub) }).sort({ createdAt: -1 }).limit(limit).lean()
  return docs.map(fromScan)
}

export async function getScan(sub, id) {
  if (!dbReady) return userStore(sub).scans.find((s) => s.id === id) ?? null
  if (!validId(id)) return null
  const d = await DiseaseScan.findOne({ _id: id, userId: await userId(sub) }).lean()
  return d ? fromScan(d) : null
}

// ---- assistant chat ----
const CHAT_KEEP = 200 // messages kept per user

export async function addChat(sub, lang, messages) {
  if (!dbReady) { userStore(sub).chat.push(...messages); return }
  await ChatHistory.updateOne(
    { userId: await userId(sub) },
    { $push: { messages: { $each: messages, $slice: -CHAT_KEEP } }, $set: { language: lang } },
    { upsert: true },
  )
}

export async function listChat(sub, limit = 100) {
  if (!dbReady) return userStore(sub).chat.slice(-limit)
  const d = await ChatHistory.findOne({ userId: await userId(sub) }, { messages: { $slice: -limit } }).lean()
  return (d?.messages ?? []).map(({ _id, at, ...m }) => ({ ...m, at: at?.toISOString?.() ?? at }))
}

// ---- irrigation logs ----
export async function addIrrigationLog(sub, entry) {
  if (!dbReady) { userStore(sub).irrigationLogs.unshift(entry); return entry }
  const d = await IrrigationLog.create({
    userId: await userId(sub), farmId: entry.farmId ? String(entry.farmId) : undefined, crop: entry.crop,
    amountMm: entry.amountMm, method: IRRIGATION_METHODS.includes(entry.method) ? entry.method : undefined,
    prediction: entry.prediction, manual: true, date: entry.date,
  })
  return fromLog(d.toObject())
}

const fromLog = (d) => ({ id: String(d._id), farmId: d.farmId, crop: d.crop, amountMm: d.amountMm, method: d.method, prediction: d.prediction, manual: d.manual, date: d.date?.toISOString?.() ?? d.date })

export async function listIrrigationLogs(sub, limit = 100) {
  if (!dbReady) return userStore(sub).irrigationLogs
  const docs = await IrrigationLog.find({ userId: await userId(sub) }).sort({ date: -1 }).limit(limit).lean()
  return docs.map(fromLog)
}
