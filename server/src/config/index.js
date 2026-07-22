import 'dotenv/config';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cookieName: process.env.COOKIE_NAME || 'rp_session',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@reconciliation.local',
    password: process.env.ADMIN_PASSWORD || 'ChangeMe123!',
    name: process.env.ADMIN_NAME || 'Admin',
  },
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
};

export const isProduction = config.env === 'production';
