const swaggerJSDoc = require("swagger-jsdoc");

const swaggerDefinition = {
  openapi: "3.0.3",
  info: {
    title: "Backend API",
    version: "1.0.0",
  },
  servers: [
    {
      // Configurable so /docs "Try it out" targets the deployed host.
      url:
        process.env.PUBLIC_API_URL ||
        `http://localhost:${process.env.PORT || 3004}`,
      description: process.env.PUBLIC_API_URL ? "Configured" : "Local",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        required: ["code", "message"],
        properties: {
          code: { type: "string", example: "TOKEN_INVALID" },
          message: { type: "string", example: "Access token invalid" },
        },
      },
    },
  },
};

module.exports = swaggerJSDoc({
  swaggerDefinition,
  apis: [
    "./src/modules/**/*.routes.js",
    "./src/docs/**/*.js",
    "./src/modules/**/*.docs.js",
  ],
});
