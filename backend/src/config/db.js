import mongoose from 'mongoose'
import { config } from './env.js'

export let dbReady = false

export async function connectDb() {
  if (!config.mongoUri) {
    console.warn('MONGODB_URI not set — using in-memory demo store (data resets on restart).')
    return
  }
  await mongoose.connect(config.mongoUri)
  dbReady = true
  console.log('MongoDB connected')
}
