import { Container } from 'typedi';
import { ConfigService } from './config.service';

export * from './env.validation';
export * from './config.service';

// Export a singleton instance of ConfigService for usage without dependency injection
export const config = Container.get(ConfigService);
