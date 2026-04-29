import { Router } from 'express';
import { listUsers, login, logout, me, refresh, register } from '../controllers/auth.controller.js';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { rateLimit } from '../middleware/rate-limit.middleware.js';
import { validateBody, validateLogin, validateRefresh, validateRegistration } from '../utils/validation.js';

const router = Router();

router.post('/register', rateLimit({ windowMs: 10 * 60 * 1000, max: 20, keyPrefix: 'register' }), validateBody(validateRegistration), register);
router.post('/login', rateLimit({ windowMs: 10 * 60 * 1000, max: 15, keyPrefix: 'login' }), validateBody(validateLogin), login);
router.post('/refresh', rateLimit({ windowMs: 10 * 60 * 1000, max: 30, keyPrefix: 'refresh' }), validateBody(validateRefresh), refresh);
router.get('/me', authenticate, me);
router.post('/logout', authenticate, logout);
router.get('/users', authenticate, authorize('admin'), listUsers);

export default router;
