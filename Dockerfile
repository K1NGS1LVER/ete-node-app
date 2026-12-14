# Production-style Dockerfile for the Node.js app.
FROM node:20-alpine

WORKDIR /app

# Dependencies first, so a source change does not invalidate the dependency layer.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY lib.js server.js ./

ENV NODE_ENV=production PORT=3000
EXPOSE 3000

# Run as the unprivileged node user that the base image provides.
USER node

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/healthz || exit 1

CMD ["node", "server.js"]
