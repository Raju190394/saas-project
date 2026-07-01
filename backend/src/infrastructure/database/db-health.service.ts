import { Service } from 'typedi';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

export interface DatabaseHealthReport {
  status: 'healthy' | 'unhealthy';
  latencyMs: number;
  error?: string;
  timestamp: string;
}

@Service()
export class DbHealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Performs database connection health checks and logs failures.
   */
  async checkHealth(): Promise<DatabaseHealthReport> {
    const report = await this.prisma.healthCheck();
    
    const result: DatabaseHealthReport = {
      status: report.status,
      latencyMs: report.latencyMs,
      error: report.error,
      timestamp: new Date().toISOString(),
    };

    if (result.status === 'unhealthy') {
      this.logger.error('Database health check failed.', new Error(result.error), {
        latencyMs: result.latencyMs,
        timestamp: result.timestamp,
      });
    } else {
      this.logger.debug('Database health check passed.', {
        latencyMs: result.latencyMs,
        timestamp: result.timestamp,
      });
    }

    return result;
  }
}
