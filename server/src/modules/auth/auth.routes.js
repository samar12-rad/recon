import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../db/pool.js';
import { config, isProduction } from '../../config/index.js';
import { comparePassword, signToken } from './auth.service.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateBody } from '../../middleware/validate.js';
import { requireAuth } from '../../middleware/auth.js';
import { unauthorized } from '../../utils/AppError.js';
import { loginLimiter } from '../../middleware/rateLimit.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProduction,
  maxAge: 8 * 60 * 60 * 1000,
};

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in with email + password, sets an httpOnly session cookie
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Logged in }
 *       401: { description: Invalid credentials }
 */
authRouter.post('/login', loginLimiter, validateBody(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { rows: [user] } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (!user || !(await comparePassword(password, user.password_hash))) {
    throw unauthorized('Invalid email or password');
  }

  const token = signToken(user);
  res.cookie(config.cookieName, token, cookieOptions);
  res.json({ user: { id: user.id, email: user.email, name: user.name } });
}));

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Clear the session cookie
 *     responses:
 *       200: { description: Logged out }
 */
authRouter.post('/logout', (req, res) => {
  res.clearCookie(config.cookieName, cookieOptions);
  res.json({ status: 'success' });
});

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get the current logged-in user
 *     responses:
 *       200: { description: Current user }
 *       401: { description: Not logged in }
 */
authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
