import { ZodError } from 'zod';

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Please fix the highlighted fields',
      errors: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Please fix the highlighted fields',
      errors: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That value already exists' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }
  const status = err.status || err.statusCode || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong' : err.message });
}
