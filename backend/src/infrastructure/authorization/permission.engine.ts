import { Service } from 'typedi';
import { RedisService } from '../redis/redis.service';
import { LoggerService } from '../logger/logger.service';
import { Action, PermissionCode, Resource } from './rbac.types';

const PERMISSION_CACHE_TTL_SECONDS = 300; // 5 minutes

@Service()
export class PermissionEngine {
  constructor(
    private readonly redisService: RedisService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Check if a set of permissions satisfies a required resource:action.
   * Supports wildcard action (*) on a resource.
   */
  hasPermission(
    userPermissions: PermissionCode[],
    resource: Resource,
    action: Action
  ): boolean {
    const exactPermission: PermissionCode = `${resource}:${action}`;
    const wildcardPermission: PermissionCode = `${resource}:${Action.ANY}`;

    const granted =
      userPermissions.includes(exactPermission) ||
      userPermissions.includes(wildcardPermission);

    this.logger.debug(
      `Permission check: ${exactPermission} → ${granted ? 'GRANTED' : 'DENIED'}`,
      { resource, action }
    );

    return granted;
  }

  /**
   * Check if user permissions satisfy ALL of the given requirements.
   */
  hasAllPermissions(
    userPermissions: PermissionCode[],
    requirements: Array<{ resource: Resource; action: Action }>
  ): boolean {
    return requirements.every(({ resource, action }) =>
      this.hasPermission(userPermissions, resource, action)
    );
  }

  /**
   * Check if user permissions satisfy ANY of the given requirements.
   */
  hasAnyPermission(
    userPermissions: PermissionCode[],
    requirements: Array<{ resource: Resource; action: Action }>
  ): boolean {
    return requirements.some(({ resource, action }) =>
      this.hasPermission(userPermissions, resource, action)
    );
  }

  /**
   * Load permissions for a role from Redis cache.
   * Returns null if not found in cache.
   */
  async getCachedPermissions(
    tenantId: string,
    roleName: string
  ): Promise<PermissionCode[] | null> {
    const cacheKey = this.buildCacheKey(tenantId, roleName);
    const cached = await this.redisService.get(cacheKey);
    if (cached) {
      this.logger.debug(`Permissions cache HIT for role: ${roleName}`, { tenantId });
      return JSON.parse(cached) as PermissionCode[];
    }
    this.logger.debug(`Permissions cache MISS for role: ${roleName}`, { tenantId });
    return null;
  }

  /**
   * Store permissions for a role into Redis cache.
   */
  async cachePermissions(
    tenantId: string,
    roleName: string,
    permissions: PermissionCode[]
  ): Promise<void> {
    const cacheKey = this.buildCacheKey(tenantId, roleName);
    await this.redisService.set(
      cacheKey,
      JSON.stringify(permissions),
      PERMISSION_CACHE_TTL_SECONDS
    );
    this.logger.debug(`Permissions cached for role: ${roleName}`, { tenantId, count: permissions.length });
  }

  /**
   * Invalidate permissions cache for a role (e.g. when role is updated).
   */
  async invalidateRoleCache(tenantId: string, roleName: string): Promise<void> {
    const cacheKey = this.buildCacheKey(tenantId, roleName);
    await this.redisService.del(cacheKey);
    this.logger.info(`Permissions cache invalidated for role: ${roleName}`, { tenantId });
  }

  private buildCacheKey(tenantId: string, roleName: string): string {
    return `rbac:permissions:${tenantId}:${roleName}`;
  }
}
