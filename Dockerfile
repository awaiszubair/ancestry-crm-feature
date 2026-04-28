# Build frontend
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# Copy frontend package files
COPY frontend/package*.json ./

# Install frontend dependencies
RUN npm ci

# Copy frontend source
COPY frontend/ .

# Build arguments - VITE_API_URL should be set as environment variable during build
# DigitalOcean passes BUILD_TIME env vars as build args
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

# Show build arg value for debugging
RUN echo "Building frontend with VITE_API_URL=$VITE_API_URL"

# Build the frontend
RUN npm run build

# Verify frontend build exists
RUN ls -la /app/frontend/dist || (echo "Frontend build failed!" && exit 1)
RUN test -f /app/frontend/dist/index.html || (echo "index.html not found!" && exit 1)

# Backend stage
FROM python:3.12-slim

WORKDIR /app

# Install system dependencies including build tools for numpy/pandas and psycopg2
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    postgresql-client \
    libpq-dev \
    python3-dev \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend/ .

# Copy frontend build from frontend-builder stage
COPY --from=frontend-builder /app/frontend/dist ./frontend_dist

# Verify frontend was copied
RUN ls -la ./frontend_dist || (echo "ERROR: frontend_dist not found!" && exit 1)
RUN test -f ./frontend_dist/index.html || (echo "ERROR: index.html not found in frontend_dist!" && exit 1)
RUN echo "Frontend build verified successfully"

# Create staticfiles directory
RUN mkdir -p staticfiles

# List what's in frontend_dist for debugging
RUN echo "Contents of frontend_dist:" && ls -la ./frontend_dist/ || true

# Collect static files (will fail if no static files, that's okay)
RUN python manage.py collectstatic --noinput || true

# Expose port
EXPOSE 8000

# Run migrations and start server
CMD python manage.py migrate && gunicorn ancestary.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2 --timeout 120

