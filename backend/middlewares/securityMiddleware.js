'use strict';

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, message = 'Qua nhieu yeu cau, vui long thu lai sau' } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${ip}:${req.baseUrl || ''}${req.path || ''}`;

    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (entry.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message
      });
    }

    entry.count += 1;
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
    }
    return next();
  };
}

// Chong gui trung giao dich (double-submit) qua header Idempotency-Key
const idemStore = new Map();
const IDEM_TTL_MS = 5 * 60 * 1000;

function idempotencyGuard(req, res, next) {
  const rawKey = req.headers['idempotency-key'];
  if (!rawKey) return next();

  const keyStr = String(rawKey).trim();
  if (keyStr.length < 8 || keyStr.length > 128) {
    return res.status(400).json({ success: false, message: 'Idempotency-Key khong hop le' });
  }

  const now = Date.now();
  const userId = req.account?.ma_tai_khoan || req.ip || 'anon';
  const cacheKey = `${userId}:${req.method}:${req.originalUrl}:${keyStr}`;

  const existing = idemStore.get(cacheKey);
  if (existing && existing.expiresAt > now) {
    if (existing.pending) {
      return res.status(409).json({ success: false, message: 'Giao dich dang duoc xu ly, vui long khong gui trung' });
    }
    return res.status(existing.status).json(existing.body);
  }

  idemStore.set(cacheKey, { pending: true, expiresAt: now + IDEM_TTL_MS });

  const origJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 200 && res.statusCode < 500) {
      idemStore.set(cacheKey, {
        pending: false,
        status: res.statusCode,
        body,
        expiresAt: Date.now() + IDEM_TTL_MS
      });
    } else {
      idemStore.delete(cacheKey);
    }
    if (idemStore.size > 2000) {
      for (const [k, v] of idemStore.entries()) {
        if (v.expiresAt <= Date.now()) idemStore.delete(k);
      }
    }
    return origJson(body);
  };

  return next();
}

module.exports = {
  securityHeaders,
  createRateLimiter,
  idempotencyGuard
};
