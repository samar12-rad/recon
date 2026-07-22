import { config } from '../config/index.js';
import { verifyToken } from '../modules/auth/auth.service.js';
import { unauthorized } from '../utils/AppError.js';

export function requireAuth(req, res, next) {
  const token = req.cookies?.[config.cookieName];
  if (!token) return next(unauthorized('Login required'));

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch {
    next(unauthorized('Session expired, please log in again'));
  }
}
