// src/server.js
// Prefer IPv4 in DNS resolution. Some hosts return AAAA (IPv6) records for
// external services (e.g. smtp.gmail.com) but have no IPv6 route, so outbound
// connections fail with ENETUNREACH — which silently breaks OTP email. Resolving
// IPv4-first avoids that failure mode. Must run before any outbound connection.
require("dns").setDefaultResultOrder("ipv4first");

// Load + validate environment BEFORE anything else reads process.env
// (config/redis, config/prisma, etc. read env at require-time).
const { validateEnv } = require("./config/env");
validateEnv();

const logger = require("./config/logger");
const http = require("http");
const app = require("./app");
const prisma = require("./config/prisma");
const redis = require("./config/redis"); // your redis client
const { Server } = require("socket.io");
const initSockets = require("./realtime");

const PORT = process.env.PORT || 3004;

(async () => {
  try {
    // Verify backing services are reachable before we start accepting traffic.
    await redis.ping();
    logger.info("redis connected");

    await prisma.$queryRaw`SELECT 1`;
    logger.info("postgres connected");

    // Create HTTP server from express app
    const server = http.createServer(app);

    // Attach Socket.IO to the same server, reusing the HTTP CORS allowlist so
    // realtime works on every configured origin (not just localhost).
    const allowedOrigins = app.locals.allowedOrigins || ["http://localhost:3000"];
    const io = new Server(server, {
      cors: {
        origin(origin, cb) {
          // Mirror the HTTP CORS policy: reject no-origin in production unless
          // explicitly allowed via CORS_ALLOW_NO_ORIGIN.
          const allowNoOrigin =
            process.env.NODE_ENV !== "production" ||
            process.env.CORS_ALLOW_NO_ORIGIN === "true";
          if (!origin) return cb(null, allowNoOrigin);
          return cb(null, allowedOrigins.includes(origin));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      },
    });

    // Initialize realtime layer (auth, handlers, publisher)
    initSockets(io);

    // Listen
    server.listen(PORT, () => {
      logger.info({ port: PORT }, "HTTP + Socket.IO server listening");
    });

    // Graceful shutdown: drain in-flight work and release connections.
    let shuttingDown = false;
    const shutdown = async (signal) => {
      if (shuttingDown) return;
      shuttingDown = true;
      logger.info({ signal }, "shutting down gracefully");
      const timer = setTimeout(() => {
        logger.error("forced shutdown after timeout");
        process.exit(1);
      }, 10000);
      try {
        io.close();
        await new Promise((resolve) => server.close(resolve));
        await prisma.$disconnect();
        await redis.quit();
        clearTimeout(timer);
        logger.info("shutdown complete");
        process.exit(0);
      } catch (err) {
        logger.error({ err }, "error during shutdown");
        process.exit(1);
      }
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    logger.fatal({ err }, "startup failed (Redis/Postgres unreachable)");
    process.exit(1);
  }
})();
