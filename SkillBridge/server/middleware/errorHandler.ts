import type { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  statusCode: number;
  details?: Record<string, string>;

  constructor(statusCode: number, message: string, details?: Record<string, string>) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.name = 'AppError';
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'API endpoint not found.' });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Malformed JSON request payload.' });
    return;
  }

  const errObj = err as {
    name?: string;
    code?: number;
    message?: string;
    errors?: Record<string, { message?: string }>;
    keyPattern?: Record<string, unknown>;
  };

  if (errObj?.name === 'ValidationError' && errObj.errors) {
    const details: Record<string, string> = {};
    for (const [field, detail] of Object.entries(errObj.errors)) {
      details[field] = detail?.message || 'Invalid value';
    }
    res.status(400).json({
      error: 'Validation failed.',
      details,
    });
    return;
  }

  if (errObj?.name === 'CastError') {
    res.status(400).json({ error: 'Invalid resource identifier format.' });
    return;
  }

  if (errObj?.code === 11000) {
    const field = errObj.keyPattern ? Object.keys(errObj.keyPattern)[0] : 'record';
    res.status(409).json({ error: `Duplicate value for ${field}.` });
    return;
  }

  if (errObj?.name === 'JsonWebTokenError' || errObj?.name === 'TokenExpiredError') {
    res.status(401).json({ error: 'Session expired or invalid token.' });
    return;
  }

  if (errObj?.name === 'MulterError') {
    res.status(400).json({ error: errObj.message || 'File upload failed.' });
    return;
  }

  console.error('[Server Error]', err instanceof Error ? err.stack || err.message : err);
  res.status(500).json({ error: 'Internal server error.' });
}
