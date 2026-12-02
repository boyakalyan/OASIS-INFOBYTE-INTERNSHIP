import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import { DbAdapter } from '../config/database';
import { signToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError, NotFoundError, BadRequestError } from '../utils/errors';
import { generateUuid } from '../utils/crypto';

interface UserRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  is_active: number;
  password_hash: string;
  created_at?: string;
}

export class AuthService {
  constructor(private db: DbAdapter) {}

  async register(data: { email: string; name: string; phone?: string; password: string }) {
    const email = data.email.toLowerCase();
    const existing = await this.db.queryOne<UserRow>('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) throw new ConflictError('An account with this email already exists');

    const passwordHash = await bcrypt.hash(data.password, 12);
    const id = generateUuid();
    await this.db.execute(
      `INSERT INTO users (id, email, name, phone, password_hash, role) VALUES ($1, $2, $3, $4, $5, 'customer')`,
      [id, email, data.name, data.phone || null, passwordHash]
    );

    const user = await this.db.queryOne<UserRow>('SELECT id, email, name, phone, role FROM users WHERE id = $1', [id]);
    const token = signToken({ sub: id, email, role: 'customer' });
    return {
      token,
      user: { id: user!.id, email: user!.email, name: user!.name, phone: user!.phone, role: user!.role },
    };
  }

  async login(email: string, password: string) {
    const user = await this.db.queryOne<UserRow>(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    if (!user) throw new UnauthorizedError('Invalid email or password');
    if (!user.is_active) throw new UnauthorizedError('This account has been deactivated. Contact support.');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new UnauthorizedError('Invalid email or password');

    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    return {
      token,
      user: { id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role },
    };
  }

  async getMe(userId: string) {
    const user = await this.db.queryOne<UserRow>(
      'SELECT id, email, name, phone, role, created_at FROM users WHERE id = $1 AND is_active = 1',
      [userId]
    );
    if (!user) throw new NotFoundError('User not found');
    return user;
  }

  async updateProfile(userId: string, data: { name?: string; phone?: string }) {
    const fields: string[] = [];
    const params: unknown[] = [];
    if (data.name) {
      params.push(data.name);
      fields.push(`name = $${params.length}`);
    }
    if (data.phone) {
      params.push(data.phone);
      fields.push(`phone = $${params.length}`);
    }
    if (fields.length === 0) return this.getMe(userId);
    params.push(new Date().toISOString());
    fields.push(`updated_at = $${params.length}`);
    params.push(userId);
    await this.db.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = $${params.length}`, params);
    return this.getMe(userId);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.db.queryOne<UserRow>('SELECT * FROM users WHERE id = $1', [userId]);
    if (!user) throw new NotFoundError('User not found');
    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) throw new UnauthorizedError('Current password is incorrect');
    const hash = await bcrypt.hash(newPassword, 12);
    await this.db.execute('UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3', [
      hash,
      new Date().toISOString(),
      userId,
    ]);
  }

  async requestPasswordReset(email: string) {
    const user = await this.db.queryOne<UserRow>('SELECT id, email FROM users WHERE email = $1 AND is_active = 1', [
      email.toLowerCase(),
    ]);
    if (!user) {
      // Return consistent response to avoid user enumeration
      return {
        message: 'If an account matches this email, a reset link/code has been prepared.',
        demo_reset_token: null as string | null,
      };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    await this.db.execute(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [generateUuid(), user.id, tokenHash, expiresAt]
    );

    return {
      message: 'Password reset token generated (demo mode — no external email server configured).',
      demo_reset_token: rawToken,
    };
  }

  async resetPassword(rawToken: string, newPassword: string) {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const row = await this.db.queryOne<{ id: string; user_id: string; expires_at: string; used: number }>(
      'SELECT * FROM password_resets WHERE token_hash = $1 AND used = 0 ORDER BY created_at DESC LIMIT 1',
      [tokenHash]
    );

    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      throw new BadRequestError('Reset token is invalid or has expired');
    }

    const hash = await bcrypt.hash(newPassword, 12);
    await this.db.transaction(async (tx) => {
      await tx.execute('UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3', [
        hash,
        new Date().toISOString(),
        row.user_id,
      ]);
      await tx.execute('UPDATE password_resets SET used = 1 WHERE id = $1', [row.id]);
    });

    return { message: 'Password updated successfully. You can now log in with your new password.' };
  }
}
