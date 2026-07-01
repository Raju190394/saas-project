import { Request, Response, NextFunction, RequestHandler } from 'express';
import { validateDto } from './validation.utility';

/**
 * Express middleware factory that validates request payloads against a Class DTO schema.
 * Replaces the raw target (req.body, req.query, or req.params) with the validated 
 * and type-casted DTO instance.
 *
 * If validation fails, throws a ValidationException which is caught by errorLoggerMiddleware.
 */
export function validateRequest(
  DtoClass: new (...args: any[]) => any,
  source: 'body' | 'query' | 'params' = 'body'
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedInstance = await validateDto(DtoClass, req[source]);
      // Mutate req source with the validated class instance to ensure type-coercion mapping propagation
      req[source] = validatedInstance;
      next();
    } catch (error) {
      next(error);
    }
  };
}
