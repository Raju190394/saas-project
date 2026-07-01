import { AsyncLocalStorage } from 'async_hooks';

export interface LoggerContextStore {
  correlationId: string;
  tenantId?: string;
  userId?: string;
}

export const loggerContextStorage = new AsyncLocalStorage<LoggerContextStore>();
