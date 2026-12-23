const AppError = require("../utils/AppError");

// Small in-memory limiter (per IP). Use a shared store if you run several instances.
const rateLimit = ({ windowMs, max, message = "Too many requests, please try again later" }) => {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits) if (h.reset < now) hits.delete(ip);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    let h = hits.get(req.ip);
    if (!h || h.reset < now) hits.set(req.ip, (h = { count: 0, reset: now + windowMs }));

    if (++h.count > max) {
      res.set("Retry-After", String(Math.ceil((h.reset - now) / 1000)));
      throw new AppError(message, 429);
    }
    next();
  };
};

module.exports = rateLimit;
