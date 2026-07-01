import { IsEnum, IsNumber, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

export enum NodeEnv {
  DEVELOPMENT = 'development',
  PRODUCTION = 'production',
  TEST = 'test',
}

export class EnvironmentVariables {
  @IsEnum(NodeEnv, {
    message: 'NODE_ENV must be either development, production, or test',
  })
  @IsOptional()
  NODE_ENV: NodeEnv = NodeEnv.DEVELOPMENT;

  @IsNumber({}, { message: 'PORT must be a number' })
  @Min(1)
  @Max(65535)
  @IsOptional()
  PORT: number = 3000;

  @IsString({ message: 'DATABASE_URL must be a string' })
  DATABASE_URL!: string;

  @IsString({ message: 'JWT_SECRET must be a string' })
  JWT_SECRET!: string;

  @IsString({ message: 'JWT_EXPIRY must be a string' })
  @IsOptional()
  JWT_EXPIRY: string = '1d';

  @IsString({ message: 'REDIS_HOST must be a string' })
  @IsOptional()
  REDIS_HOST: string = '127.0.0.1';

  @IsNumber({}, { message: 'REDIS_PORT must be a number' })
  @Min(1)
  @Max(65535)
  @IsOptional()
  REDIS_PORT: number = 6379;

  @IsString({ message: 'REDIS_PASSWORD must be a string' })
  @IsOptional()
  REDIS_PASSWORD?: string;

  @IsString({ message: 'LOG_LEVEL must be a string' })
  @IsOptional()
  LOG_LEVEL: string = 'info';
}
