import { logger } from '../utils/logger.js';

export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (error, req, res, next) => {
  const statusCode = error.statusCode || 500;
  logger.error(error.message, { path: req.originalUrl, statusCode, details: error.details });
  res.status(statusCode).json({
    message: error.message || 'Unexpected server error',
    details: error.details || undefined
  });
};
