import crypto from 'crypto';
import { store } from '../models/store.js';
import { db } from '../utils/database.js';
import { ApiError } from '../utils/api-error.js';

const statusSteps = ['Scheduled', 'In Transit', 'Delivered', 'Delayed'];

const buildProgress = (shipment) => {
  const step = statusSteps.indexOf(shipment.status);
  return step >= 0 ? Math.max(15, step * 33) : 20;
};

export const listShipments = () =>
  store.shipments.map((shipment) => ({
    ...shipment,
    progress: buildProgress(shipment)
  }));

export const createShipment = (payload) => {
  const shipment = {
    id: `shp_${crypto.randomUUID().slice(0, 8)}`,
    crop: payload.crop.trim(),
    from: payload.from.trim(),
    to: payload.to.trim(),
    status: payload.status || 'Scheduled',
    eta: payload.eta,
    coordinates: [Number(payload.lat || 0), Number(payload.lng || 0)],
    vehicleId: payload.vehicleId.trim(),
    farmerName: payload.farmerName?.trim() || 'Unknown Farmer',
    weight: payload.weight?.trim() || '5 tons',
    distance: payload.distance?.trim() || '120 km',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.push('shipments', shipment);
  return { ...shipment, progress: buildProgress(shipment) };
};

export const updateShipment = (shipmentId, payload) => {
  const existing = store.shipments.find((item) => item.id === shipmentId);
  if (!existing) {
    throw new ApiError(404, 'Shipment not found');
  }

  db.replace('shipments', (shipments) =>
    shipments.map((shipment) =>
      shipment.id === shipmentId
        ? {
            ...shipment,
            crop: payload.crop !== undefined ? String(payload.crop).trim() : shipment.crop,
            from: payload.from !== undefined ? String(payload.from).trim() : shipment.from,
            to: payload.to !== undefined ? String(payload.to).trim() : shipment.to,
            status: payload.status !== undefined ? payload.status : shipment.status,
            eta: payload.eta !== undefined ? payload.eta : shipment.eta,
            vehicleId: payload.vehicleId !== undefined ? String(payload.vehicleId).trim() : shipment.vehicleId,
            farmerName: payload.farmerName !== undefined ? String(payload.farmerName).trim() : shipment.farmerName,
            weight: payload.weight !== undefined ? String(payload.weight).trim() : shipment.weight,
            distance: payload.distance !== undefined ? String(payload.distance).trim() : shipment.distance,
            coordinates:
              payload.lat !== undefined || payload.lng !== undefined
                ? [Number(payload.lat ?? shipment.coordinates?.[0] ?? 0), Number(payload.lng ?? shipment.coordinates?.[1] ?? 0)]
                : shipment.coordinates,
            updatedAt: new Date().toISOString()
          }
        : shipment
    )
  );

  const updated = store.shipments.find((item) => item.id === shipmentId);
  return { ...updated, progress: buildProgress(updated) };
};

export const deleteShipment = (shipmentId) => {
  const existing = store.shipments.find((item) => item.id === shipmentId);
  if (!existing) {
    throw new ApiError(404, 'Shipment not found');
  }

  db.replace('shipments', (shipments) => shipments.filter((shipment) => shipment.id !== shipmentId));
};
