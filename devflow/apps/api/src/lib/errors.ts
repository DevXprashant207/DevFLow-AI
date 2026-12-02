export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const Errors = {
  unauthorized: (message = "Authentication is required.") =>
    new AppError(401, "UNAUTHORIZED", message),
  forbidden: (message = "You do not have permission to perform this action.") =>
    new AppError(403, "FORBIDDEN", message),
  notFound: (message = "Resource not found.") =>
    new AppError(404, "NOT_FOUND", message),
  conflict: (message: string, details?: unknown) =>
    new AppError(409, "CONFLICT", message, details),
  validation: (message: string, details?: unknown) =>
    new AppError(422, "VALIDATION_ERROR", message, details),
  tooManyRequests: (message = "Too many requests. Try again later.") =>
    new AppError(429, "RATE_LIMITED", message),
};
