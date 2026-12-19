// In-memory store used when MONGODB_URI is not set, so the API is demoable with zero setup.
// With MongoDB configured, services/repo.js stores per-user data in Atlas instead.
// Crop recommendations stay here in both modes: they are short-lived lookups, not records.
import { DEMO_FARMS, DEMO_SCANS } from '../data/demoData.js'

const byUser = new Map()

export function userStore(userId) {
  if (!byUser.has(userId)) {
    byUser.set(userId, {
      farms: structuredClone(DEMO_FARMS),
      scans: structuredClone(DEMO_SCANS),
      irrigationLogs: [],
      chat: [],
      recommendations: new Map(),
    })
  }
  return byUser.get(userId)
}
