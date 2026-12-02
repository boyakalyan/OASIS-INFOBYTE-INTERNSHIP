import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from './auth';
import { env } from '../config/env';
import { ForbiddenError } from '../utils/errors';

export function issueCsrfCookie(res: Response): string {
  const token = crypto.randomBytes(24).toString('hex');
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by frontend JS to echo in X-CSRF-Token header
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  });
  return token;
}

/**
 * Double-submit CSRF guard for cookie-authenticated mutating requests.
 * Requests using an explicit Authorization: Bearer header (e.g. automated API tests)
 * are exempt from cookie CSRF checks, while browser cookie sessions must send X-CSRF-Token.
 */
export function verifyCsrfIfCookieSession(req: Request, _res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  const hasSessionCookie = Boolean(req.cookies?.[SESSION_COOKIE_NAME]);
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (!hasSessionCookie || hasBearer) {
    return next();
  }

  const cookieCsrf = req.cookies?.[CSRF_COOKIE_NAME];
  const headerCsrf = req.headers['x-csrf-token'];
  if (!cookieCsrf || typeof headerCsrf !== 'string' || cookieCsrf !== headerCsrf) {
    return next(new ForbiddenError('Invalid or missing CSRF token'));
  }

  next();
}
