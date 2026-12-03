export class AppError extends Error {
  constructor(message, statusCode = 500, errors = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request.', errors = []) {
    super(message, 400, errors);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.', errors = []) {
    super(message, 401, errors);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.', errors = []) {
    super(message, 404, errors);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict.', errors = []) {
    super(message, 409, errors);
  }
}
