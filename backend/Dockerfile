# Use Python 3.9 base image
FROM python:3.9-slim

# Set working directory
WORKDIR /app

# Install system dependencies for PyAudio and other packages
RUN apt-get update && apt-get install -y \
    python3-dev \
    portaudio19-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the application code and configuration files
COPY src/ ./src/
COPY firebase.json .
COPY .env .

# Set environment variables
ENV PYTHONPATH=/app
ENV MODULE_NAME=src.app.main
ENV VARIABLE_NAME=app

# Command to run the application
CMD uvicorn src.app.main:app --host 0.0.0.0 --port ${PORT:-8000}