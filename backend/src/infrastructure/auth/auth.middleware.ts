import { Response, NextFunction, RequestHandler } from 'express';
import { Container } from 'typedi';
import { TokenService } from './token.service';
import { loggerContextStorage } from '../logger/logger-context';
import { AuthenticatedRequest } from './types';

/**
 * Express middleware that authenticates Bearer tokens and propagates 
 * user/tenant contexts to request store and logger context storage.
 */
export const authenticateRequest: RequestHandler = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const tokenService = Container.get(TokenService);

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      status: 401,
      message: 'Access token missing or malformed. Use Bearer token scheme.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = tokenService.verifyAccessToken(token);

    // Attach authenticated user details to the request object
    req.user = {
      userId: payload.userId,
      tenantId: payload.tenantId,
      email: payload.email,
      role: payload.role,
    };

    // Propagate authenticated context to AsyncLocalStorage logger context
    const store = loggerContextStorage.getStore();
    if (store) {
      store.tenantId = payload.tenantId;
      store.userId = payload.userId;
    }

    next();
  } catch (error) {
    res.status(401).json({
      status: 401,
      message: 'Invalid or expired access token',
    });
  }
};
