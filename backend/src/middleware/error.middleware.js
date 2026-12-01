// One place that turns any thrown error into a clean JSON response.
// Express 5 automatically forwards errors from async controllers here,
// so controllers don't need a try/catch around everything.

export const notFound = (req, res) => {
  res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  console.error("Error:", err.message);
  const status = err.status || 500;
  // Don't leak internal error details to the client for unexpected (500) errors.
  const message = status === 500 ? "Something went wrong on the server" : err.message;
  res.status(status).json({ success: false, error: message });
};
