FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm i

# Copy frontend code
COPY . .

# Build arguments - VITE_API_URL should be set as environment variable during build
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Build the app
RUN npm run build

# Production stage
FROM node:20-alpine

RUN npm i -g serve

WORKDIR /app

COPY --from=builder /app/dist .

ENTRYPOINT [ "serve", "-s", "/app", "-l", "3000" ]
