// Loads .env for non-docker / bare-host runs and fail-fast validates config.
// dotenv.config() does NOT override variables already present in the
// environment, so docker-compose `env_file` values always take precedence.
require("dotenv").config();
const logger = require("./logger");

// Hard requirements: the app cannot function at all without these.
const REQUIRED = [
  "DATABASE_URL",
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "REDIS_URL",
];

// Known insecure defaults that must never ship to a real deploy.
const PLACEHOLDERS = new Set([
  "your-very-secure-secret-key",
  "some-strong-secret",
  "change-me-openssl-rand-hex-32",
  "change-me-openssl-rand-hex-24",
]);

const SECRET_KEYS = [
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "INTERNAL_EXPORT_KEY",
];

function validateEnv() {
  const problems = [];

  const missing = REQUIRED.filter(
    (k) => !process.env[k] || String(process.env[k]).trim() === ""
  );
  if (missing.length) {
    problems.push(`Missing required env var(s): ${missing.join(", ")}`);
  }

  const placeholder = SECRET_KEYS.filter((k) =>
    PLACEHOLDERS.has(String(process.env[k] || "").trim())
  );
  if (placeholder.length) {
    problems.push(
      `Insecure placeholder value for: ${placeholder.join(
        ", "
      )} (generate with: openssl rand -hex 32)`
    );
  }

  // Production must not run with default/weak infrastructure credentials.
  if (process.env.NODE_ENV === "production") {
    const weak = [];
    if (/:postgres@/.test(process.env.DATABASE_URL || "")) {
      weak.push("DATABASE_URL uses the default 'postgres' password");
    }
    if (["minioadmin", "minioadmin123"].includes(process.env.S3_SECRET_ACCESS_KEY)) {
      weak.push("S3_SECRET_ACCESS_KEY is a known default value");
    }
    for (const k of SECRET_KEYS) {
      const v = String(process.env[k] || "");
      if (v && v.length < 24) weak.push(`${k} is too short (need >= 24 chars)`);
    }
    if (weak.length) {
      problems.push(
        `Weak/default credentials are not allowed in production: ${weak.join("; ")}`
      );
    }
  }

  if (problems.length) {
    logger.fatal(
      { problems },
      "Invalid environment configuration; see backend/.env.example"
    );
    process.exit(1);
  }

  // Soft warnings: feature-specific config that degrades gracefully.
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    logger.warn("SMTP not fully configured - email OTP is disabled");
  }
  if (!process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    logger.warn("S3 credentials missing - avatar upload will fail");
  }
}

module.exports = { validateEnv };
