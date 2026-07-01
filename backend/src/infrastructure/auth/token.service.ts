import { Service } from 'typedi';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { ConfigService } from '../config/config.service';
import { RedisService } from '../redis/redis.service';
import { LoggerService } from '../logger/logger.service';

export interface UserSessionPayload {
  userId: string;
  tenantId: string;
  email: string;
  role: string;
}

export interface AccessTokenPayload extends UserSessionPayload {
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string; // userId
  tenantId: string;
  jti: string; // session ID
  type: 'refresh';
}

export interface SessionData {
  userId: string;
  tenantId: string;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

@Service()
export class TokenService {
  private readonly jwtSecret: string;
  private readonly refreshExpirySeconds = 7 * 24 * 60 * 60; // 7 Days
  private readonly accessExpirySeconds = 15 * 60; // 15 Minutes

  constructor(
    configService: ConfigService,
    private readonly redisService: RedisService,
    private readonly logger: LoggerService
  ) {
    this.jwtSecret = configService.jwt.secret;
  }

  /**
   * Generate a JWT access token for authentication.
   */
  generateAccessToken(payload: UserSessionPayload): string {
    return jwt.sign(
      {
        ...payload,
        type: 'access',
      },
      this.jwtSecret,
      { expiresIn: this.accessExpirySeconds }
    );
  }

  /**
   * Generate a JWT refresh token and register an active session in Redis.
   */
  async generateRefreshToken(
    payload: Omit<UserSessionPayload, 'role'>,
    ip?: string,
    userAgent?: string
  ): Promise<string> {
    const jti = crypto.randomUUID();
    const sessionKey = this.getSessionKey(payload.tenantId, payload.userId, jti);

    const sessionData: SessionData = {
      userId: payload.userId,
      tenantId: payload.tenantId,
      ip,
      userAgent,
      createdAt: new Date().toISOString(),
    };

    // Store session in Redis with 7 days expiration
    await this.redisService.set(sessionKey, JSON.stringify(sessionData), this.refreshExpirySeconds);
    this.logger.debug(`Session created in Redis: ${sessionKey}`);

    const tokenPayload: RefreshTokenPayload = {
      sub: payload.userId,
      tenantId: payload.tenantId,
      jti,
      type: 'refresh',
    };

    return jwt.sign(tokenPayload, this.jwtSecret, { expiresIn: this.refreshExpirySeconds });
  }

  /**
   * Verify an access token. Returns decoded payload.
   */
  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as AccessTokenPayload;
      if (decoded.type !== 'access') {
        throw new Error('Invalid token type: Expected access token');
      }
      return decoded;
    } catch (error) {
      this.logger.debug('Access token verification failed.', { error: error instanceof Error ? error.message : String(error) });
      throw new Error('Invalid or expired access token');
    }
  }

  /**
   * Verify a refresh token and check if its session is still valid in Redis.
   */
  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as RefreshTokenPayload;
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type: Expected refresh token');
      }

      // Check if session is registered and active in Redis
      const sessionKey = this.getSessionKey(decoded.tenantId, decoded.sub, decoded.jti);
      const sessionExists = await this.redisService.exists(sessionKey);

      if (!sessionExists) {
        throw new Error('Session has been revoked or expired');
      }

      return decoded;
    } catch (error) {
      this.logger.debug('Refresh token verification failed.', { error: error instanceof Error ? error.message : String(error) });
      throw new Error('Invalid or expired refresh token');
    }
  }

  /**
   * Revoke a single active session.
   */
  async revokeSession(tenantId: string, userId: string, jti: string): Promise<void> {
    const sessionKey = this.getSessionKey(tenantId, userId, jti);
    await this.redisService.del(sessionKey);
    this.logger.info(`Session revoked: ${sessionKey}`);
  }

  /**
   * Revoke all active sessions for a user (e.g. global logout or password reset).
   */
  async revokeAllUserSessions(tenantId: string, userId: string): Promise<void> {
    const pattern = `session:${tenantId}:${userId}:*`;
    const redisClient = this.redisService.getClient();
    
    // Scan and delete keys matching pattern
    let cursor = '0';
    do {
      const reply = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = reply[0];
      const keys = reply[1];
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
    } while (cursor !== '0');

    this.logger.info(`All sessions revoked for user ${userId} in tenant ${tenantId}`);
  }

  private getSessionKey(tenantId: string, userId: string, jti: string): string {
    return `session:${tenantId}:${userId}:${jti}`;
  }
}
