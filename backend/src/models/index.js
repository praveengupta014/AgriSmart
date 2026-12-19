// Mongoose schemas for the 10 collections in blueprint §05.
// Images live in S3 — documents store only the S3 key. Timestamps are UTC.
import mongoose from 'mongoose'

const { Schema, model, Types } = mongoose
const ref = (name) => ({ type: Types.ObjectId, ref: name, required: true, index: true })
const opts = { timestamps: true }

const User = model('User', new Schema({
  cognitoId: { type: String, required: true, unique: true },
  name: { type: String, trim: true, maxlength: 80 },
  phone: { type: String, trim: true, maxlength: 20 },
  preferredLanguage: { type: String, enum: ['hi', 'en', 'gu', 'mr', 'pa', 'raj'], default: 'hi' },
  role: { type: String, enum: ['farmer', 'expert', 'admin'], default: 'farmer' },
  district: String,
  state: String,
}, opts), 'users')

const Farm = model('Farm', new Schema({
  userId: ref('User'),
  name: { type: String, required: true, maxlength: 80 },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } }, // [lon, lat]
  district: String,
  state: String,
  areaAcres: { type: Number, min: 0, max: 10000 },
  soilType: { type: String, enum: ['sandy', 'loamy', 'clay', 'black', 'red', 'alluvial'] },
  irrigationSource: String,
  // Summary the app shows on the farm card; full history lives in crop_records / soil_records.
  crops: [Schema.Types.Mixed],
  soil: Schema.Types.Mixed,
}, opts).index({ location: '2dsphere' }), 'farms')

const SoilRecord = model('SoilRecord', new Schema({
  farmId: ref('Farm'),
  N: Number, P: Number, K: Number,
  ph: { type: Number, min: 0, max: 14 },
  moisture: Number,
  source: { type: String, enum: ['lab', 'sensor', 'manual'], default: 'manual' },
  testedOn: Date,
}, opts), 'soil_records')

const CropRecord = model('CropRecord', new Schema({
  farmId: ref('Farm'),
  crop: { type: String, required: true },
  variety: String,
  sownOn: Date,
  stage: { type: String, enum: ['initial', 'vegetative', 'flowering', 'maturity', 'harvested'] },
  expectedHarvest: Date,
  status: { type: String, enum: ['active', 'harvested', 'failed'], default: 'active' },
}, opts), 'crop_records')

const DiseaseScan = model('DiseaseScan', new Schema({
  userId: ref('User'),
  farmId: { type: Types.ObjectId, ref: 'Farm' },
  crop: String,
  s3Key: String,
  disease: String,
  confidence: Number,
  uncertain: Boolean,
  imageQuality: { ok: Boolean, issues: [String] },
  guidanceShown: [String],
  modelVersion: String,
  result: Schema.Types.Mixed, // full ml-service response, returned as-is by GET /disease/:id
}, opts).index({ userId: 1, createdAt: -1 }), 'disease_scans')

const WeatherRecord = model('WeatherRecord', new Schema({
  farmId: { type: Types.ObjectId, ref: 'Farm', index: true },
  lat: Number, lon: Number,
  current: Schema.Types.Mixed,
  daily: [Schema.Types.Mixed],
  alerts: [Schema.Types.Mixed],
  provider: String,
  fetchedAt: { type: Date, default: Date.now },
}, opts), 'weather_records')

const IrrigationLog = model('IrrigationLog', new Schema({
  userId: ref('User'),
  farmId: String, // app farm id; demo farms use short ids like "f1", so not an ObjectId ref
  crop: String,
  date: { type: Date, default: Date.now },
  amountMm: Number,
  durationMin: Number,
  method: { type: String, enum: ['flood', 'drip', 'sprinkler', 'furrow'] },
  prediction: Schema.Types.Mixed,
  manual: { type: Boolean, default: true },
}, opts), 'irrigation_logs')

const MarketPrice = model('MarketPrice', new Schema({
  crop: { type: String, index: true },
  mandi: String, district: String, state: String,
  min: Number, max: Number, modal: Number,
  date: { type: Date, index: true },
  source: String,
}, opts), 'market_prices')

const ChatHistory = model('ChatHistory', new Schema({
  userId: ref('User'),
  language: String,
  messages: [{ role: { type: String, enum: ['user', 'assistant'] }, text: String, voice: Boolean, sources: [Schema.Types.Mixed], at: { type: Date, default: Date.now } }],
}, opts), 'chat_history')

const Notification = model('Notification', new Schema({
  userId: ref('User'),
  type: { type: String, enum: ['weather', 'irrigation', 'disease', 'market'] },
  message: String,
  read: { type: Boolean, default: false },
}, opts).index({ userId: 1, createdAt: -1 }), 'notifications')

export { User, Farm, SoilRecord, CropRecord, DiseaseScan, WeatherRecord, IrrigationLog, MarketPrice, ChatHistory, Notification }
