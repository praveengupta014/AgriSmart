import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { randomUUID } from 'node:crypto'
import { config } from '../config/env.js'

// Private bucket; the app uploads via short-lived presigned URLs (blueprint §06/§08).
const s3 = config.s3Bucket ? new S3Client({ region: config.awsRegion }) : null

export const s3Enabled = Boolean(s3)

export async function presignUpload(userId, contentType) {
  if (!s3) return null
  const key = `scans/${userId}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}`
  const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket: config.s3Bucket, Key: key, ContentType: contentType }), { expiresIn: 300 })
  return { key, url }
}

export async function putImage(userId, buffer, contentType) {
  if (!s3) return null
  const key = `scans/${userId}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}`
  await s3.send(new PutObjectCommand({ Bucket: config.s3Bucket, Key: key, Body: buffer, ContentType: contentType }))
  return key
}

export async function presignView(key) {
  if (!s3 || !key) return null
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: config.s3Bucket, Key: key }), { expiresIn: 600 })
}
