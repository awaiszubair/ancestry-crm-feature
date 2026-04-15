# IMPORTANT: This Dockerfile should NOT be used directly
# DigitalOcean should use the root Dockerfile (./Dockerfile) with build context "."
# This file exists only as a fallback and will fail with a clear error

FROM python:3.12-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    libpq-dev \
    python3-dev \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

RUN python3.12 -m venv /var/opt/venv

ENV PATH="/var/opt/venv/bin:$PATH"

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY . .
