import 'dotenv/config'

export const env = {
  port: Number(process.env.PORT || 4000),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'portfolio',
    password: process.env.DB_PASSWORD || 'portfolio',
    database: process.env.DB_NAME || 'portfolio',
  },
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'admin',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  uploadsDir: process.env.UPLOADS_DIR || 'uploads',
  github: {
    username: process.env.GITHUB_USER || '',
    token: process.env.GITHUB_TOKEN || '',
  },
  isProd: process.env.NODE_ENV === 'production',
}
