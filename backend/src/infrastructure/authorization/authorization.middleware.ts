import { Response, NextFunction, RequestHandler } from 'express';
import { Container } from 'typedi';
import { PolicyEvaluator } from './policy.evaluator';
import { Action, PermissionCode, PolicyRequirement, Resource } from './rbac.types';
import { AuthenticatedRequest } from '../auth/types';

/**
 * Middleware factory that enforces a resource:action permission on authenticated routes.
 * Must be placed AFTER authenticateRequest middleware.
 *
 * Usage:
 *   router.post('/invoices', authenticateRequest, authorize(Resource.SALES_INVOICE, Action.CREATE), handler)
 */
export function authorize(resource: Resource, action: Action): RequestHandler {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({
        status: 401,
        message: 'Authentication required. No user context found.',
      });
      return;
    }

    // Permissions are injected onto req.user.permissions by the auth middleware
    // using the permission engine cache (loaded during request lifecycle)
    const permissions: PermissionCode[] = (req as any).permissions || [];

    const evaluator = Container.get(PolicyEvaluator);
    const context = evaluator.buildContext(user, permissions);

    const result = evaluator.evaluate(context, { resource, action });

    if (!result.granted) {
      res.status(403).json({
        status: 403,
        message: `Access denied: insufficient permissions for '${resource}:${action}'`,
      });
      return;
    }

    next();
  };
}

/**
 * Middleware factory that enforces ALL of the given requirements.
 */
export function authorizeAll(requirements: PolicyRequirement[]): RequestHandler {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({ status: 401, message: 'Authentication required.' });
      return;
    }

    const permissions: PermissionCode[] = (req as any).permissions || [];
    const evaluator = Container.get(PolicyEvaluator);
    const context = evaluator.buildContext(user, permissions);
    const result = evaluator.evaluateAll(context, requirements);

    if (!result.granted) {
      res.status(403).json({ status: 403, message: result.reason });
      return;
    }

    next();
  };
}

/**
 * Middleware factory that enforces ANY of the given requirements (OR logic).
 */
export function authorizeAny(requirements: PolicyRequirement[]): RequestHandler {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({ status: 401, message: 'Authentication required.' });
      return;
    }

    const permissions: PermissionCode[] = (req as any).permissions || [];
    const evaluator = Container.get(PolicyEvaluator);
    const context = evaluator.buildContext(user, permissions);
    const result = evaluator.evaluateAny(context, requirements);

    if (!result.granted) {
      res.status(403).json({ status: 403, message: result.reason });
      return;
    }

    next();
  };
}
