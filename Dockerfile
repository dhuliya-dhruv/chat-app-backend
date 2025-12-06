# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json tsconfig.json ./

# Install all dependencies (dev + prod)
RUN npm ci

# Copy source code
COPY . .

# Build TS -> dist
RUN npm run build


# Stage 2: Production
FROM node:20-alpine AS production

WORKDIR /app

# Copy only package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production

# Copy compiled code
COPY --from=builder /app/dist ./dist

# Copy Sequelize config file
COPY .sequelizerc ./

# Copy Sequelize CLI config (needed for migrations)
COPY src/database/migrations ./src/database/migrations
COPY src/database/config.js ./src/database/config.js

ENV NODE_ENV=production
EXPOSE 3001

# Run migrations first using local CLI, then start server from dist
CMD ["node", "dist/index.js"]

