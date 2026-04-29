import { Router } from 'express';
import { createInventory, getInventory, removeInventory, updateInventory } from '../controllers/inventory.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody, validateInventoryItem } from '../utils/validation.js';

const router = Router();

router.get('/', authenticate, getInventory);
router.post('/', authenticate, validateBody(validateInventoryItem), createInventory);
router.patch('/:itemId', authenticate, updateInventory);
router.delete('/:itemId', authenticate, removeInventory);

export default router;
