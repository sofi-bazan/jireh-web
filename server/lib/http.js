/** Error HTTP esperado: el errorHandler lo traduce a { error, details }. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Express 4 no captura promesas rechazadas: este wrapper las manda a next(). */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
