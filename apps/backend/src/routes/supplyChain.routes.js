import { Router } from 'express';
import { addShipment, getShipments, patchShipment, removeShipment } from '../controllers/supplyChain.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody, validateShipment } from '../utils/validation.js';

const router = Router();

router.get('/shipments', authenticate, getShipments);
router.post('/shipments', authenticate, validateBody(validateShipment), addShipment);
router.patch('/shipments/:shipmentId', authenticate, patchShipment);
router.delete('/shipments/:shipmentId', authenticate, removeShipment);

export default router;
