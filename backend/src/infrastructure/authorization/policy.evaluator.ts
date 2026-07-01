import { Service } from 'typedi';
import { LoggerService } from '../logger/logger.service';
import {
  Action,
  AuthorizationContext,
  PermissionCode,
  PolicyRequirement,
  Resource,
} from './rbac.types';
import { PermissionEngine } from './permission.engine';

export interface PolicyResult {
  granted: boolean;
  reason: string;
}

@Service()
export class PolicyEvaluator {
  constructor(
    private readonly permissionEngine: PermissionEngine,
    private readonly logger: LoggerService
  ) {}

  /**
   * Evaluate a single resource:action policy for the current user.
   */
  evaluate(
    context: AuthorizationContext,
    requirement: PolicyRequirement
  ): PolicyResult {
    const { resource, action } = requirement;

    const granted = this.permissionEngine.hasPermission(
      context.permissions,
      resource,
      action
    );

    const result: PolicyResult = {
      granted,
      reason: granted
        ? `User '${context.email}' has permission '${resource}:${action}'`
        : `User '${context.email}' is denied '${resource}:${action}' — insufficient permissions`,
    };

    if (!granted) {
      this.logger.warn('Authorization denied.', {
        userId: context.userId,
        tenantId: context.tenantId,
        role: context.role,
        resource,
        action,
      });
    }

    return result;
  }

  /**
   * Evaluate that user satisfies ALL of the given requirements.
   */
  evaluateAll(
    context: AuthorizationContext,
    requirements: PolicyRequirement[]
  ): PolicyResult {
    for (const req of requirements) {
      const result = this.evaluate(context, req);
      if (!result.granted) {
        return result;
      }
    }

    return {
      granted: true,
      reason: `User '${context.email}' satisfies all required policies`,
    };
  }

  /**
   * Evaluate that user satisfies ANY of the given requirements.
   */
  evaluateAny(
    context: AuthorizationContext,
    requirements: PolicyRequirement[]
  ): PolicyResult {
    for (const req of requirements) {
      const result = this.evaluate(context, req);
      if (result.granted) {
        return {
          granted: true,
          reason: `User '${context.email}' satisfies at least one required policy`,
        };
      }
    }

    return {
      granted: false,
      reason: `User '${context.email}' does not satisfy any of the required policies`,
    };
  }

  /**
   * Build an authorization context from request-level data and a permission set.
   */
  buildContext(
    user: { userId: string; tenantId: string; email: string; role: string },
    permissions: PermissionCode[]
  ): AuthorizationContext {
    return {
      userId: user.userId,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
      permissions,
    };
  }
}
