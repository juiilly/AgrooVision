import { Router } from 'express';
import { getWeather } from '../controllers/weather.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticate, getWeather);

export default router;
