import { Container } from 'typedi';
import { RedisService } from './redis.service';

export * from './redis.service';

// Export a singleton instance of RedisService for usage without dependency injection
export const redis = Container.get(RedisService);
