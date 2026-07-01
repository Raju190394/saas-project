import { Service } from 'typedi';
import pino, { Logger } from 'pino';
import pretty from 'pino-pretty';
import { ConfigService } from '../config/config.service';
import { loggerContextStorage } from './logger-context';

@Service()
export class LoggerService {
  private readonly logger: Logger;

  constructor(configService: ConfigService) {
    const isDev = configService.app.env === 'development';

    // If in development, format logs locally using pino-pretty stream in the main thread
    const stream = isDev
      ? pretty({
          colorize: true,
          translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l',
          ignore: 'pid,hostname,correlationId,tenantId,userId',
          messageFormat: (log: Record<string, any>, messageKey: string) => {
            const correlationId = log.correlationId ? `[CID: ${log.correlationId}] ` : '';
            const tenantId = log.tenantId ? `[Tenant: ${log.tenantId}] ` : '';
            return `${correlationId}${tenantId}${log[messageKey]}`;
          },
        })
      : undefined;

    this.logger = pino(
      {
        name: 'saas-erp-backend',
        level: configService.app.logLevel,
        mixin() {
          // Automatically inject current execution context (correlationId, tenantId, userId)
          const store = loggerContextStorage.getStore();
          if (store) {
            return {
              correlationId: store.correlationId,
              tenantId: store.tenantId,
              userId: store.userId,
            };
          }
          return {};
        },
      },
      stream
    );
  }

  info(message: string, context?: Record<string, any>): void {
    if (context) {
      this.logger.info(context, message);
    } else {
      this.logger.info(message);
    }
  }

  error(message: string, error?: Error | unknown, context?: Record<string, any>): void {
    const logData: Record<string, any> = { ...context };
    if (error instanceof Error) {
      logData.err = {
        message: error.message,
        stack: error.stack,
        name: error.name,
      };
    } else if (error) {
      logData.err = error;
    }
    this.logger.error(logData, message);
  }

  warn(message: string, context?: Record<string, any>): void {
    if (context) {
      this.logger.warn(context, message);
    } else {
      this.logger.warn(message);
    }
  }

  debug(message: string, context?: Record<string, any>): void {
    if (context) {
      this.logger.debug(context, message);
    } else {
      this.logger.debug(message);
    }
  }
}
