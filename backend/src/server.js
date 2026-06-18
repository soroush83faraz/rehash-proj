// src/server.js
const http = require("http");
const app = require("./app");
const redis = require("./config/redis"); // your redis client
const { Server } = require("socket.io");
const initSockets = require("./realtime");

const PORT = process.env.PORT || 3004;

(async () => {
  try {
    // Test Redis connection once at startup
    const pong = await redis.ping();
    console.log("Redis connected:", pong); // "PONG"

    // Create HTTP server from express app
    const server = http.createServer(app);

    // Attach Socket.IO to the same server
    // Read CORS origins from environment variable
    const socketCorsOrigins = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
      : ["http://localhost:3000", "http://127.0.0.1:3000"];

    console.log("[Socket.IO] CORS origins:", socketCorsOrigins);

    const io = new Server(server, {
      cors: {
        origin: socketCorsOrigins,
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      },
    });

    // Initialize realtime layer (auth, handlers, publisher)
    initSockets(io);

    // Listen
    server.listen(PORT, () => {
      console.log(`HTTP + Socket.IO server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to connect to Redis:", err);
    process.exit(1);
  }
})();
