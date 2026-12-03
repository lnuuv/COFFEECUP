'use strict';
// Security headers for every response. The pages load only their own scripts (no inline script),
// so the policy can forbid inline script entirely. That is what stops injected text from running as code.
function securityHeaders(config) {
  const connect = ["'self'", config.supabaseUrl].filter(Boolean).join(' ');
  const img = ["'self'", 'data:', 'blob:', 'https://images.unsplash.com', config.supabaseUrl].filter(Boolean).join(' ');
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "style-src-attr 'unsafe-inline'", // React sets style="" on a few elements; scripts stay locked down
    "font-src 'self' https://fonts.gstatic.com",
    `img-src ${img}`,
    `connect-src ${connect}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(config.isProduction ? ['upgrade-insecure-requests'] : []),
  ].join('; ');

  return (req, res, next) => {
    res.set({
      'Content-Security-Policy': csp,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
      'Cross-Origin-Opener-Policy': 'same-origin',
      ...(config.isProduction ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : {}),
    });
    if (req.path.startsWith('/admin') || req.path.startsWith('/api/') || req.path.startsWith('/pay')) {
      res.set('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  };
}

module.exports = { securityHeaders };
