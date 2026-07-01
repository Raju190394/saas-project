import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContextStore {
  tenantId: string;
  tenantSubdomain: string;
  companyId?: string;
  branchId?: string;
  plantId?: string;
}

export const tenantContextStorage = new AsyncLocalStorage<TenantContextStore>();

/**
 * Retrieve the current tenant context for the executing request.
 * Throws if called outside a request context (e.g. in a background job without seeding).
 */
export function getCurrentTenantContext(): TenantContextStore {
  const store = tenantContextStorage.getStore();
  if (!store) {
    throw new Error(
      'TenantContext is not available. Ensure tenant-context middleware is applied to this route.'
    );
  }
  return store;
}

/**
 * Safe version — returns null if no context is available.
 */
export function getTenantContextOrNull(): TenantContextStore | null {
  return tenantContextStorage.getStore() ?? null;
}
