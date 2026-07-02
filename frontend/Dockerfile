FROM node:22.12-bookworm-slim AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .

# NEXT_PUBLIC_* values are compiled into the client bundle at build time, so
# they must be supplied here (not at container runtime). Override per deploy:
#   docker build --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com .
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:3004
ARG NEXT_PUBLIC_OFFLINE_TILES=
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_OFFLINE_TILES=$NEXT_PUBLIC_OFFLINE_TILES
RUN npm run build

FROM node:22.12-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.* ./

USER node
EXPOSE 3000
CMD ["npm", "run", "start"]
