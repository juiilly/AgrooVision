import { Router } from 'express';
import { askChatbot } from '../controllers/chatbot.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { rateLimit } from '../middleware/rate-limit.middleware.js';
import { validateBody, validateQuestion } from '../utils/validation.js';

const router = Router();

router.post(
  '/',
  authenticate,
  rateLimit({ windowMs: 60 * 1000, max: 20, keyPrefix: 'chatbot' }),
  validateBody(validateQuestion),
  askChatbot
);

export default router;
