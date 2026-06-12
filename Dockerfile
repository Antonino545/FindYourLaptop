# Use an official lightweight Python runtime
FROM python:3.11-slim

# Set the working directory in the container
WORKDIR /app

# Install system dependencies needed for some Python packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy only requirements first to leverage Docker cache
COPY Python/requirements.txt /app/Python/requirements.txt

# Install dependencies, forcing PyTorch to use the CPU-only version
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r /app/Python/requirements.txt

# Copy Python application files
COPY Python /app/Python

# Copy the pre-computed data directory (dataset and embeddings)
COPY data /app/data

# Set environment variables
ENV PYTHONPATH=/app/Python
ENV PORT=7860
ENV PYTHONUNBUFFERED=1

# Expose the port Hugging Face Spaces expects
EXPOSE 7860

# Run the application using Gunicorn with explicit request and output logging
CMD ["gunicorn", "--bind", "0.0.0.0:7860", "--timeout", "120", "--pythonpath", "Python", "--access-logfile", "-", "--capture-output", "--log-level", "info", "webapp.app:app"]