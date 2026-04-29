import { Router } from 'express';
import { addFarm, getFarmAnalytics, getMapData, getSoilHealth, listFarms, removeFarm } from '../controllers/farm.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody, validateFarm } from '../utils/validation.js';

const router = Router();

router.get('/', authenticate, listFarms);
router.post('/', authenticate, validateBody(validateFarm), addFarm);
router.get('/analytics', authenticate, getFarmAnalytics);
router.get('/map/live', authenticate, getMapData);
router.get('/:farmId/soil-health', authenticate, getSoilHealth);
router.delete('/:farmId', authenticate, removeFarm);

export default router;
