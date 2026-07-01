import { Request, Response, NextFunction } from 'express';
import { Container } from 'typedi';
import { LoggerService } from './logger.service';
import { ConfigService } from '../config/config.service';
import { loggerContextStorage } from './logger-context';

/**
   * Express error-handling middleware that logs uncaught errors 
   * and returns a standardized JSON API error response.
   */
export function errorLoggerMiddleware(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void {
  const logger = Container.get(LoggerService);
  const config = Container.get(ConfigService);
  
  const store = loggerContextStorage.getStore();
  const correlationId = store?.correlationId;
  
  const status = err.status || err.statusCode || 500;
  const isDev = config.app.env === 'development';

  // Log the detailed error stack trace along with request attributes
  logger.error(
    `Unhandled exception on ${req.method} ${req.originalUrl}: ${err.message || String(err)}`,
    err,
    {
      method: req.method,
      url: req.originalUrl,
      query: req.query,
      ip: req.ip,
      statusCode: status,
    }
  );

  // Return a client-friendly error response
  res.status(status).json({
    status,
    message: status === 500 && !isDev ? 'Internal Server Error' : err.message || 'Internal Server Error',
    correlationId,
    ...(isDev && {
      stack: err.stack,
      details: err.details || undefined,
    }),
  });
}
