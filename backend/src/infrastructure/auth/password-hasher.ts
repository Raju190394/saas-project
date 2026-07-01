import { Service } from 'typedi';
import * as bcrypt from 'bcrypt';

@Service()
export class PasswordHasher {
  private readonly saltRounds = 10;

  /**
   * Hash a plain-text password using bcrypt.
   */
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Compare a plain-text password with an existing bcrypt hash.
   */
  async compare(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
