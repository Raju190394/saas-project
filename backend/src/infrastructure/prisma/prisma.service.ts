import { PrismaClient } from '@prisma/client';
import { Service } from 'typedi';
import { ConfigService } from '../config/config.service';

@Service()
export class PrismaService extends PrismaClient {
  constructor(configService: ConfigService) {
    const isDev = configService.app.env === 'development';
    super({
      datasources: {
        db: {
          url: configService.database.url,
        },
      },
      log: isDev 
        ? [
            { emit: 'stdout', level: 'query' },
            { emit: 'stdout', level: 'info' },
            { emit: 'stdout', level: 'warn' },
            { emit: 'stdout', level: 'error' },
          ]
        : [
            { emit: 'stdout', level: 'error' },
          ],
    });
  }

  /**
   * Run a set of operations in a transaction block.
   * Exposes the transaction client (tx) to the execution function.
   */
  async runInTransaction<T>(
    fn: (tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => Promise<T>
  ): Promise<T> {
    return this.$transaction(fn);
  }

  /**
   * Health check to verify the database connection is active and responding.
   */
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      // Execute a lightweight query to check DB availability
      await this.$queryRawUnsafe('SELECT 1');
      return {
        status: 'healthy',
        latencyMs: Date.now() - start,
      };
    } catch (error: any) {
      return {
        status: 'unhealthy',
        latencyMs: Date.now() - start,
        error: error.message || String(error),
      };
    }
  }

  /**
   * Gracefully close the database connection.
   */
  async shutdown(): Promise<void> {
    try {
      await this.$disconnect();
    } catch (error) {
      // Silence or print shutdown error depending on execution environment
      console.error('Failed to close Prisma connection gracefully:', error);
    }
  }
}
