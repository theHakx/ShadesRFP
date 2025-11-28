// src/middlewares/error.js
import createError from 'http-errors';
import logger from '../config/logger.js';

export function notFound(req, res, next) {
  next(createError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const payload = {
    message: err.message || 'Internal Server Error',
  };

  if (status >= 500) {
    logger.error({ err, path: req.originalUrl }, 'Server error');
  } else {
    logger.warn({ err, path: req.originalUrl }, 'Client error');
  }

  res.status(status).json(payload);
}