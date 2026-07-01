import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { validateSync } from 'class-validator';
import { Service } from 'typedi';
import { EnvironmentVariables, NodeEnv } from './env.validation';

export interface AppConfig {
  env: NodeEnv;
  port: number;
  logLevel: string;
}

export interface DbConfig {
  url: string;
}

export interface JwtConfig {
  secret: string;
  expiry: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
}

@Service()
export class ConfigService {
  private readonly envVariables: EnvironmentVariables;

  constructor() {
    // Load environment variables from .env file
    const envPath = path.resolve(process.cwd(), '.env');
    dotenv.config({ path: envPath });

    this.envVariables = this.validateInput(process.env);
  }

  private validateInput(envConfig: NodeJS.ProcessEnv): EnvironmentVariables {
    const envVars = new EnvironmentVariables();
    
    envVars.NODE_ENV = (envConfig.NODE_ENV as NodeEnv) || NodeEnv.DEVELOPMENT;
    envVars.PORT = envConfig.PORT ? parseInt(envConfig.PORT, 10) : 3000;
    envVars.DATABASE_URL = envConfig.DATABASE_URL || '';
    envVars.JWT_SECRET = envConfig.JWT_SECRET || '';
    envVars.JWT_EXPIRY = envConfig.JWT_EXPIRY || '1d';
    envVars.REDIS_HOST = envConfig.REDIS_HOST || '127.0.0.1';
    envVars.REDIS_PORT = envConfig.REDIS_PORT ? parseInt(envConfig.REDIS_PORT, 10) : 6379;
    envVars.REDIS_PASSWORD = envConfig.REDIS_PASSWORD;
    envVars.LOG_LEVEL = envConfig.LOG_LEVEL || 'info';

    const errors = validateSync(envVars, { skipMissingProperties: false });

    if (errors.length > 0) {
      const message = errors
        .map((error) => {
          const constraints = error.constraints ? Object.values(error.constraints).join(', ') : '';
          return `${error.property}: ${constraints}`;
        })
        .join('\n');
      throw new Error(`Configuration validation error:\n${message}`);
    }

    return envVars;
  }

  get app(): AppConfig {
    return {
      env: this.envVariables.NODE_ENV,
      port: this.envVariables.PORT,
      logLevel: this.envVariables.LOG_LEVEL,
    };
  }

  get database(): DbConfig {
    return {
      url: this.envVariables.DATABASE_URL,
    };
  }

  get jwt(): JwtConfig {
    return {
      secret: this.envVariables.JWT_SECRET,
      expiry: this.envVariables.JWT_EXPIRY,
    };
  }

  get redis(): RedisConfig {
    return {
      host: this.envVariables.REDIS_HOST,
      port: this.envVariables.REDIS_PORT,
      password: this.envVariables.REDIS_PASSWORD,
    };
  }
}
