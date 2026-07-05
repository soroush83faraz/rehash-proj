const redis = require("../config/redis");

async function cooldown(key, seconds) {
  const remaining = await redis.ttl(key);

  if (remaining > 0) {
    throw {
      status: 429,
      code: "TOO_MANY_REQUESTS",
      message: `قبل از تلاش مجدد ${remaining} ثانیه صبر کنید.`
    };
  }

  await redis.set(key, "1", "EX", seconds);
}

async function slidingWindowLimit(key, max, windowSeconds) {
  const current = await redis.incr(key);

  if (current === 1) {
    await redis.expire(key, windowSeconds);
  }

  if (current > max) {
    throw {
      status: 429,
      code: "LIMIT_EXCEEDED",
      message: `شما به محدودیت  ${max} بار تلاش رسیدید. لطفا بعدا دوباره اقدام کنید.`
    };
  }
}

// -----------------------------------------------------------------------------
// Failed-attempt counter (for brute-force protection on verify endpoints).
// Increment on each wrong guess; block once the max is reached; reset on success.
// -----------------------------------------------------------------------------
async function registerFailedAttempt(key, windowSeconds) {
  const current = await redis.incr(key);
  if (current === 1) {
    await redis.expire(key, windowSeconds);
  }
  return current;
}

async function getAttemptCount(key) {
  const raw = await redis.get(key);
  return raw ? Number(raw) : 0;
}

async function resetAttempts(key) {
  await redis.del(key);
}

module.exports = {
  cooldown,
  slidingWindowLimit,
  registerFailedAttempt,
  getAttemptCount,
  resetAttempts
};