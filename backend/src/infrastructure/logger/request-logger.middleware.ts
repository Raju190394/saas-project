import { Request, Response, NextFunction } from 'express';
import * as crypto from 'crypto';
import { loggerContextStorage } from './logger-context';
import { LoggerService } from './logger.service';
import { Container } from 'typedi';

export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  const logger = Container.get(LoggerService);

  // Extract correlation ID from headers or generate a new UUID
  const correlationId = (req.headers['x-correlation-id'] || req.headers['x-request-id'] || crypto.randomUUID()) as string;
  
  // Extract tenant ID and user ID if available (from authorization middleware later)
  const tenantId = req.headers['x-tenant-id'] as string | undefined;
  const userId = req.headers['x-user-id'] as string | undefined;

  // Set response header to return the correlation ID
  res.setHeader('x-correlation-id', correlationId);

  const contextStore = {
    correlationId,
    tenantId,
    userId,
  };

  // Run the request inside the AsyncLocalStorage storage context
  loggerContextStorage.run(contextStore, () => {
    const startTime = Date.now();
    const { method, originalUrl, ip } = req;

    // Log request start
    logger.info(`HTTP ${method} ${originalUrl} - Start`, {
      ip,
      userAgent: req.headers['user-agent'],
    });

    // Listen to response finish to log response details and latency
    res.on('finish', () => {
      const durationMs = Date.now() - startTime;
      const statusCode = res.statusCode;

      logger.info(`HTTP ${method} ${originalUrl} - Done [${statusCode}] in ${durationMs}ms`, {
        statusCode,
        durationMs,
      });
    });

    next();
  });
}
