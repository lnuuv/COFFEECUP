'use strict';
// Small per-instance limiter. The database still validates every operation; this only slows down abuse.
function rateLimit({ windowMs = 60_000, max = 90, key = (req) => req.ip } = {}) {
  const windows = new Map();
  setInterval(() => {
    const cut = Date.now() - windowMs;
    for (const [k, w] of windows) if (w.start < cut) windows.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    const k = key(req);
    let entry = windows.get(k);
    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      windows.set(k, entry);
    }
    entry.count += 1;
    if (entry.count > max) return res.status(429).json({ message: 'rate_limit_exceeded' });
    next();
  };
}

module.exports = { rateLimit };
