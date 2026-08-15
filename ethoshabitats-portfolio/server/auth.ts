import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";

const sessions = new Map<string, number>();
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

// Generic in-memory sliding-window rate limiter, keyed by caller-chosen
// strings (e.g. `login:<ip>`, `contact:<ip>`) so unrelated endpoints don't
// share the same budget.
const rateLimitBuckets = new Map<string, { count: number; windowStart: number }>();

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key);

  if (!bucket || now - bucket.windowStart > windowMs) {
    rateLimitBuckets.set(key, { count: 1, windowStart: now });
    return true;
  }

  if (bucket.count >= maxAttempts) return false;

  bucket.count += 1;
  return true;
}

export function resetRateLimit(key: string): void {
  rateLimitBuckets.delete(key);
}

function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    throw new Error("ADMIN_PASSWORD is not set in environment");
  }
  return password;
}

function timingSafeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function login(password: string): string | null {
  const expected = getAdminPassword();
  if (!timingSafeEqual(password, expected)) return null;

  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

export function logout(token: string): void {
  sessions.delete(token);
}

function isValidToken(token: string): boolean {
  const expiresAt = sessions.get(token);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

/**
 * Generic over the route's params type purely so it stays transparent to
 * inference. Written as plain `Request`, it pinned the handler chain's param
 * type to the catch-all `ParamsDictionary`, and every guarded route's
 * `req.params.id` widened to `string | string[]` — which is what stopped
 * `next build` from type-checking. It reads only the Authorization header, so
 * it has no opinion about params either way.
 */
export function requireAuth<P>(req: Request<P>, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = header.slice(7);
  if (!isValidToken(token)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
}
