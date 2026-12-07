import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  res.status(status).json({
    error: status >= 500 && env.nodeEnv === 'production'
      ? 'Internal server error.'
      : err.message || 'Unexpected server error.',
  });
}
