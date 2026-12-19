import 'dotenv/config'
import { createApp } from './src/app.js'
import { config } from './src/config/env.js'
import { connectDb } from './src/config/db.js'

await connectDb()
const app = createApp()
app.listen(config.port, () => {
  console.log(`AgriSmart API on http://localhost:${config.port}  (mode: ${config.demoMode ? 'demo' : 'production'})`)
})
