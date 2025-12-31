const swaggerJSDoc = require("swagger-jsdoc");

const swaggerDefinition = {
  openapi: "3.0.3",
  info: {
    title: "Backend API",
    version: "1.0.0",
  },
  servers: [
    { url: "http://localhost:3004", description: "Local" },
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
