export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Something went wrong';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}`;
  }
  if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with these details already exists.';
  }
  if (err.name === 'ProviderNotConfiguredError') {
    statusCode = 503;
  }
  if (err.name === 'UnsafeUrlError') {
    statusCode = 400;
  }

  const expectedProviderError = err.name === 'ProviderNotConfiguredError';
  if (statusCode >= 500 && !expectedProviderError) console.error(err);

  res.status(statusCode).json({
    message,
    ...(process.env.NODE_ENV === 'development' && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  });
};

export default errorHandler;
