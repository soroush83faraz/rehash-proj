const app = require('./app');
const redis = require('./config/redis');  // <-- import your redis client

const PORT = process.env.PORT || 3004;

(async () => {
  try {
    // Test Redis connection once at startup
    const pong = await redis.ping();
    console.log("Redis connected:", pong); // should print "PONG"

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

  } catch (err) {
    console.error("Failed to connect to Redis:", err);
    process.exit(1); // shutdown if Redis is required
  }
})();
