export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Wraps async route handlers so rejected promises reach the error handler.
export const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path.join('.') || '_'] = issue.message;
    return res.status(400).json({ error: 'Please fix the highlighted fields.', fields });
  }
  req.body = result.data;
  next();
};

export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === '23503') return res.status(409).json({ error: 'This record is in use by other data. Deactivate it instead of deleting it.' });
  if (err?.code === '23505') return res.status(409).json({ error: 'That already exists.' });
  if (err?.code === '23514' || err?.code === '22P02') return res.status(400).json({ error: 'Some values are invalid.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
