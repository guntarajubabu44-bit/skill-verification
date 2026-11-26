<<<<<<< HEAD
# Multi-stage production Dockerfile for AAROGYA DRISHTI Backend
# Node.js 22 LTS on Alpine Linux for minimal attack surface (<150MB)

FROM node:22-alpine AS builder

WORKDIR /app

# Install build dependencies for native modules (sharp, bcrypt)
RUN apk add --no-cache python3 make g++ vips-dev

COPY package*.json ./
RUN npm ci --only=production

COPY . .

# Production runner stage
FROM node:22-alpine AS runner

WORKDIR /app

# Install runtime dependencies for Sharp image processing
RUN apk add --no-cache vips

ENV NODE_ENV=production
ENV PORT=5000

# Copy node_modules and application code
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src
COPY --from=builder /app/docs ./docs
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/app.js ./app.js
COPY --from=builder /app/server.js ./server.js
COPY --from=builder /app/package.json ./package.json

# Create private uploads directory and assign ownership
RUN mkdir -p /app/private-uploads && chown -R node:node /app

# Run as non-root user for security hardening
USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/v1/health || exit 1

CMD ["node", "server.js"]
=======
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:5000/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm", "start"]
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
