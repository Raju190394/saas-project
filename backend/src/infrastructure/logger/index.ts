import { Container } from 'typedi';
import { LoggerService } from './logger.service';

export * from './logger-context';
export * from './logger.service';
export * from './request-logger.middleware';
export * from './error-logger.middleware';

// Export a singleton instance of LoggerService for usage without dependency injection
export const logger = Container.get(LoggerService);
