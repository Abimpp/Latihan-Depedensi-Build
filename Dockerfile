# Multi-stage Dockerfile (Standar Build Reproducible)
# Stage 1: Builder
FROM node:20.11.1-alpine AS builder
WORKDIR /app

# Copy manifest & lockfile terlebih dahulu untuk memanfaatkan Docker layer cache
COPY package*.json ./
RUN npm ci

# Copy source code dan jalankan build
COPY . .
RUN npm run build

# Stage 2: Production runtime (image lebih kecil, tanpa devDependencies & build tools)
FROM node:20.11.1-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./

EXPOSE 3000
CMD ["node", "dist/index.js"]
