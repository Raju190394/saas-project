import { Service } from 'typedi';
import Redis from 'ioredis';
import { ConfigService } from '../config/config.service';
import { LoggerService } from '../logger/logger.service';

@Service()
export class RedisService {
  private readonly client: Redis;

  constructor(
    configService: ConfigService,
    private readonly logger: LoggerService
  ) {
    const redisConfig = configService.redis;
    
    this.client = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password || undefined,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 100, 2000);
        this.logger.warn(`Redis connection lost. Retrying in ${delay}ms... (attempt ${times})`);
        return delay;
      },
    });

    this.client.on('connect', () => {
      this.logger.info('Connected to Redis server.');
    });

    this.client.on('error', (err) => {
      this.logger.error('Redis error occurred:', err);
    });
  }

  /**
   * Get raw Redis client.
   */
  getClient(): Redis {
    return this.client;
  }

  /**
   * Set key-value pair with TTL.
   */
  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.client.set(key, value);
    }
  }

  /**
   * Get value by key.
   */
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  /**
   * Delete key.
   */
  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  /**
   * Check if key exists.
   */
  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  /**
   * Health check to verify Redis is running and responding to PING.
   */
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      const pong = await this.client.ping();
      if (pong !== 'PONG') {
        throw new Error(`Unexpected ping response: ${pong}`);
      }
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
   * Disconnect from Redis pool gracefully.
   */
  async shutdown(): Promise<void> {
    try {
      this.logger.info('Closing Redis connection...');
      await this.client.quit();
    } catch (error) {
      this.logger.error('Failed to close Redis connection gracefully:', error);
    }
  }
}
