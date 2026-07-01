import { Service } from 'typedi';
import { DbConnectionManager } from './db-connection.manager';
import { LoggerService } from '../logger/logger.service';

@Service()
export class DbStartupValidator {
  constructor(
    private readonly connectionManager: DbConnectionManager,
    private readonly logger: LoggerService
  ) {}

  /**
   * Validates database availability at application start.
   * Throws a fatal error if connection is not reachable after retry budget.
   */
  async validate(): Promise<void> {
    try {
      this.logger.info('Running database startup validation...');
      await this.connectionManager.connect();
      this.logger.info('Database startup validation passed. Database is ready.');
    } catch (error) {
      this.logger.error('Database startup validation failed! Application cannot start.', error);
      throw error;
    }
  }
}
