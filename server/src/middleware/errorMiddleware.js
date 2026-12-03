import { Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { sendError } from '../utils/response.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
    errors: [],
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors || [],
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Malformed JSON request body.',
      errors: [],
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendError(res, {
        statusCode: 409,
        message: 'A record with these unique details already exists.',
        errors: [],
      });
    }
    if (err.code === 'P2025') {
      return sendError(res, {
        statusCode: 404,
        message: 'Requested resource was not found.',
        errors: [],
      });
    }
  }

  if (env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  return sendError(res, {
    statusCode: 500,
    message: env.NODE_ENV === 'production' ? 'Internal server error.' : err?.message || 'Internal server error.',
    errors: [],
  });
}
