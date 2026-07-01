import { AsyncLocalStorage } from 'async_hooks';

/**
 * Information attached to each request for audit logging.
 * Populated by audit middleware after authentication & tenant resolution.
 */
export interface AuditContext {
  requestId: string; // correlation id for the HTTP request
  tenantId: string;
  userId: string;
  // Optional hierarchical IDs for multi‑tenant data segregation
  companyId?: string;
  branchId?: string;
  plantId?: string;
  action: string; // e.g., 'CREATE', 'UPDATE', 'DELETE', 'LOGIN'
  entity: string; // e.g., 'sales_order', 'user'
  entityId?: string;
  ipAddress?: string;
  userAgent?: string;
}

/** AsyncLocalStorage instance that propagates the audit context through async call chains. */
export const auditContextStorage = new AsyncLocalStorage<AuditContext>();

/** Run a function within a populated audit context */
export function runWithAuditContext<T>(ctx: AuditContext, fn: () => T): T {
  return auditContextStorage.run(ctx, fn);
}

/** Retrieve the current audit context – throws if accessed outside a request */
export function getCurrentAuditContext(): AuditContext {
  const ctx = auditContextStorage.getStore();
  if (!ctx) {
    throw new Error('Audit context not available. Ensure audit middleware is applied.');
  }
  return ctx;
}
