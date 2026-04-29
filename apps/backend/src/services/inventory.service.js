import crypto from 'crypto';
import { store } from '../models/store.js';
import { db } from '../utils/database.js';
import { ApiError } from '../utils/api-error.js';

export const listInventory = () => store.inventory;

export const addInventoryItem = (payload) => {
  const item = {
    id: `inv_${crypto.randomUUID().slice(0, 8)}`,
    crop: payload.crop.trim(),
    quantityTons: Number(payload.quantityTons),
    warehouse: payload.warehouse.trim(),
    quality: payload.quality,
    updatedAt: new Date().toISOString()
  };

  db.push('inventory', item);
  return item;
};

export const updateInventoryItem = (itemId, payload) => {
  const existing = store.inventory.find((item) => item.id === itemId);
  if (!existing) {
    throw new ApiError(404, 'Inventory item not found');
  }

  db.replace('inventory', (items) =>
    items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            ...payload,
            quantityTons:
              payload.quantityTons !== undefined ? Number(payload.quantityTons) : item.quantityTons,
            updatedAt: new Date().toISOString()
          }
        : item
    )
  );

  return store.inventory.find((item) => item.id === itemId);
};

export const deleteInventoryItem = (itemId) => {
  const existing = store.inventory.find((item) => item.id === itemId);
  if (!existing) {
    throw new ApiError(404, 'Inventory item not found');
  }

  db.replace('inventory', (items) => items.filter((item) => item.id !== itemId));
};
