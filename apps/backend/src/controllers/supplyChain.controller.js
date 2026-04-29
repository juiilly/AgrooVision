import { createShipment, deleteShipment, listShipments, updateShipment } from '../services/supplyChain.service.js';

export const getShipments = (req, res) => {
  res.json({ shipments: listShipments() });
};

export const addShipment = (req, res, next) => {
  try {
    const shipment = createShipment(req.body);
    res.status(201).json({ shipment });
  } catch (error) {
    next(error);
  }
};

export const patchShipment = (req, res, next) => {
  try {
    const shipment = updateShipment(req.params.shipmentId, req.body);
    res.json({ shipment });
  } catch (error) {
    next(error);
  }
};

export const removeShipment = (req, res, next) => {
  try {
    deleteShipment(req.params.shipmentId);
    res.json({ message: 'Shipment removed successfully' });
  } catch (error) {
    next(error);
  }
};
