const pino = require("pino");

const level = process.env.LOG_LEVEL || "info";
const isProd = process.env.NODE_ENV === "production";

// Dev: human-readable, colorized, SYNCHRONOUS output (so logs flush before any
// process.exit). Prod: structured JSON to stdout. The pretty stream is guarded
// so a prod-only install without pino-pretty never crashes at startup.
let stream;
if (!isProd) {
  try {
    const pretty = require("pino-pretty");
    stream = pretty({
      colorize: true,
      translateTime: "SYS:standard",
      ignore: "pid,hostname",
    });
  } catch {
    // pino-pretty not installed — fall back to JSON on stdout.
  }
}

const options = {
  level,
  // Never let secrets/tokens/credentials leak into logs.
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'req.headers["x-internal-key"]',
      "*.password",
      "*.passwordHash",
      "*.token",
      "*.accessToken",
      "*.refreshToken",
      "*.codeHash",
    ],
    censor: "[redacted]",
  },
};

const logger = stream ? pino(options, stream) : pino(options);

module.exports = logger;
