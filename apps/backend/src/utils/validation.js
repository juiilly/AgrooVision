import { ApiError } from './api-error.js';

export const validateBody = (validator) => (req, res, next) => {
  try {
    validator(req.body || {});
    next();
  } catch (error) {
    next(error);
  }
};

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const asNumber = (value) => Number(value);
const isFiniteNumber = (value) => Number.isFinite(asNumber(value));

export const validateRegistration = (body) => {
  const roles = ['farmer', 'admin', 'supplier'];
  if (!body.name || body.name.trim().length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters long');
  }
  if (!body.email || !isEmail(body.email)) {
    throw new ApiError(400, 'A valid email is required');
  }
  if (!body.password || body.password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long');
  }
  if (!roles.includes(body.role)) {
    throw new ApiError(400, 'Role must be farmer, admin, or supplier');
  }
};

export const validateLogin = (body) => {
  if (!body.email || !isEmail(body.email)) {
    throw new ApiError(400, 'A valid email is required');
  }
  if (!body.password) {
    throw new ApiError(400, 'Password is required');
  }
};

export const validateRefresh = (body) => {
  if (!body.refreshToken) {
    throw new ApiError(400, 'Refresh token is required');
  }
};

export const validateQuestion = (body) => {
  if (!body.question || body.question.trim().length < 3) {
    throw new ApiError(400, 'Question must be at least 3 characters long');
  }
};

export const validateFarm = (body) => {
  if (!body.name?.trim()) throw new ApiError(400, 'Farm name is required');
  if (!body.cropType?.trim()) throw new ApiError(400, 'Crop type is required');
  if (!body.soilType?.trim()) throw new ApiError(400, 'Soil type is required');
  if (!body.region?.trim()) throw new ApiError(400, 'Region is required');
  if (!isFiniteNumber(body.landSize) || asNumber(body.landSize) <= 0) throw new ApiError(400, 'Land size must be a positive number');
  if (!isFiniteNumber(body.lat) || !isFiniteNumber(body.lng)) throw new ApiError(400, 'Latitude and longitude are required');
};

export const validateInventoryItem = (body) => {
  if (!body.crop?.trim()) throw new ApiError(400, 'Crop name is required');
  if (!body.warehouse?.trim()) throw new ApiError(400, 'Warehouse is required');
  if (!isFiniteNumber(body.quantityTons) || asNumber(body.quantityTons) < 0) throw new ApiError(400, 'Quantity must be zero or more');
  if (!body.quality?.trim()) throw new ApiError(400, 'Quality is required');
};

export const validateShipment = (body) => {
  if (!body.crop?.trim()) throw new ApiError(400, 'Crop is required');
  if (!body.from?.trim()) throw new ApiError(400, 'Origin is required');
  if (!body.to?.trim()) throw new ApiError(400, 'Destination is required');
  if (!body.vehicleId?.trim()) throw new ApiError(400, 'Vehicle id is required');
  if (!body.eta) throw new ApiError(400, 'ETA is required');
};
