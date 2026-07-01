import { Service } from 'typedi';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

@Service()
export class DbConnectionManager {
  private isConnected: boolean = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Connect to the database with a built-in retry mechanism using exponential backoff.
   */
  async connect(maxRetries = 5, baseDelayMs = 1000): Promise<void> {
    if (this.isConnected) {
      this.logger.debug('Database is already connected.');
      return;
    }

    this.logger.info('Initializing database connection...');

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Prisma connects lazily, so we trigger a connect call and verify with a health check query
        await this.prisma.$connect();
        
        const health = await this.prisma.healthCheck();
        if (health.status !== 'healthy') {
          throw new Error(health.error || 'Health check failed');
        }

        this.isConnected = true;
        this.logger.info('Successfully connected to the database.');
        return;
      } catch (error) {
        this.isConnected = false;
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        
        this.logger.warn(
          `Database connection attempt ${attempt}/${maxRetries} failed. Retrying in ${delay}ms...`,
          { error: error instanceof Error ? error.message : String(error) }
        );

        if (attempt === maxRetries) {
          this.logger.error(
            'Failed to establish database connection after maximum retry attempts.',
            error
          );
          throw new Error('Database connection failed. Max retries exceeded.');
        }

        await this.sleep(delay);
      }
    }
  }

  /**
   * Disconnect from the database.
   */
  async disconnect(): Promise<void> {
    if (!this.isConnected) {
      return;
    }

    this.logger.info('Closing database connection pool...');
    await this.prisma.shutdown();
    this.isConnected = false;
    this.logger.info('Database connection closed.');
  }

  /**
   * Check current connection status flag.
   */
  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
