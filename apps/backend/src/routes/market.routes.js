import { Router } from 'express';
import { getMarket } from '../controllers/market.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, getMarket);

export default router;
