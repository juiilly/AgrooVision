import { addInventoryItem, deleteInventoryItem, listInventory, updateInventoryItem } from '../services/inventory.service.js';

export const getInventory = (req, res) => {
  res.json({ inventory: listInventory() });
};

export const createInventory = (req, res, next) => {
  try {
    const item = addInventoryItem(req.body);
    res.status(201).json({ item });
  } catch (error) {
    next(error);
  }
};

export const updateInventory = (req, res, next) => {
  try {
    const item = updateInventoryItem(req.params.itemId, req.body);
    res.json({ item });
  } catch (error) {
    next(error);
  }
};

export const removeInventory = (req, res, next) => {
  try {
    deleteInventoryItem(req.params.itemId);
    res.json({ message: 'Inventory item removed successfully' });
  } catch (error) {
    next(error);
  }
};
