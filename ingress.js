const { rateLimit } = require('express-rate-limit');

function limitPublicRequests(app) {
  if (process.env.TRUSTED_PROXY_CIDRS) {
    app.set('trust proxy', process.env.TRUSTED_PROXY_CIDRS);
  }

  app.use(rateLimit({
    windowMs: 60_000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // With no trusted proxy, Express intentionally ignores forwarding headers.
    validate: { xForwardedForHeader: false, forwardedHeader: false },
  }));
}

module.exports = { limitPublicRequests };
