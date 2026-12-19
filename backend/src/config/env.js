// Central config. Secrets come from env (locally .env, in AWS from Secrets Manager → ECS task env).
const bool = (v) => v === '1' || v === 'true'

export const config = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI ?? '',
  awsRegion: process.env.AWS_REGION ?? 'ap-south-1',
  s3Bucket: process.env.S3_BUCKET ?? '',
  cognito: {
    userPoolId: process.env.COGNITO_USER_POOL_ID ?? '',
    clientId: process.env.COGNITO_CLIENT_ID ?? '',
  },
  bedrock: {
    enabled: bool(process.env.BEDROCK_ENABLED),
    region: process.env.BEDROCK_REGION ?? process.env.AWS_REGION ?? 'us-east-1',
    // Bedrock (Mantle) model IDs take the "anthropic." prefix.
    modelId: process.env.BEDROCK_MODEL_ID ?? 'anthropic.claude-opus-5-5',
  },
  mlServiceUrl: process.env.ML_SERVICE_URL ?? 'http://localhost:8000',
  dataGovApiKey: process.env.DATA_GOV_API_KEY ?? '',
}

// Demo mode = no Cognito configured: every request runs as a demo farmer.
config.demoMode = !config.cognito.userPoolId
