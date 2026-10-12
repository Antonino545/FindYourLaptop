# ==============================================================================
# Stage 1: Build the React SPA Frontend
# ==============================================================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/React

# Copy package definitions first for Docker layer caching
COPY React/package*.json ./

# Install dependencies (fallback to npm install if lockfile has drift)
RUN npm ci || npm install

# Copy React source code
COPY React ./

# Build production bundle (generates /app/React/dist)
RUN npm run build

# ==============================================================================
# Stage 2: Python Runtime + Academic Dataset + Embedded Static Frontend
# ==============================================================================
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies needed for C-extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first to leverage Docker layer caching
COPY Python/requirements.txt /app/Python/requirements.txt

# Install dependencies with CPU-only PyTorch (reduces memory and container size)
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r /app/Python/requirements.txt

# Copy Python backend files
COPY Python /app/Python

# Copy pre-computed academic catalog and vector embeddings
COPY data /app/data

# Copy built frontend assets from Stage 1 for unified full-stack serving
COPY --from=frontend-builder /app/React/dist /app/React/dist

# Environment variables
ENV PYTHONPATH=/app/Python
ENV PYTHONUNBUFFERED=1

# Expose default port (dynamic $PORT provided by Render at runtime)
EXPOSE 7860

# Run Gunicorn with 1 worker and 4 threads to strictly fit in Render Free Tier (512MB RAM)
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-7860} --workers 1 --threads 4 --timeout 120 --pythonpath Python --access-logfile - --capture-output --log-level info webapp.app:app"]