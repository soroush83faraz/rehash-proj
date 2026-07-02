const Redis = require("ioredis");
const log = require("./logger").child({ module: "redis" });

const redis = new Redis(process.env.REDIS_URL, {
  // Fail commands after a few retries instead of hanging forever.
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  // Bounded reconnect backoff (200ms, 400ms, ... capped at 2s).
  retryStrategy(times) {
    return Math.min(times * 200, 2000);
  },
});

// Without an 'error' listener, ioredis connection-level errors (e.g. Redis
// restart) are thrown as uncaught exceptions and crash the process.
redis.on("error", (err) => {
  log.error({ err }, "connection error");
});
redis.on("ready", () => log.info("ready"));

module.exports = redis;
