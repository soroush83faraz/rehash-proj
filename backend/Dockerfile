# Pinned base for reproducible builds.
FROM node:22.12-bookworm-slim

# Prisma's query engine needs openssl at runtime (absent from -slim).
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy manifests first for layer caching; install exactly from the lockfile.
COPY package*.json ./
RUN npm ci

# Copy source. node_modules/.env/.git are excluded via .dockerignore, so the
# image relies solely on the in-container install.
COPY . .

# Generate Prisma Client against the installed engine.
RUN npx prisma generate

# Drop root.
USER node

EXPOSE 3004

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3004/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

# exec-form so node is the container's main process and receives SIGTERM.
CMD ["node", "src/server.js"]
