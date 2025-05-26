#!/bin/bash

# Initialize Docker Manager application
echo "Initializing Docker Manager application..."

# Create .env files from examples
echo "Creating .env files from examples..."
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "Created frontend .env file"
fi

if [ ! -f "backend/.env" ]; then
  cp backend/.env.example backend/.env
  echo "Created backend .env file"
fi

# Clean up any existing node_modules to prevent build issues
echo "Cleaning up existing node_modules..."
rm -rf node_modules package-lock.json
rm -rf backend/node_modules backend/package-lock.json

# Install dependencies
echo "Installing frontend dependencies..."
npm install

echo "Installing backend dependencies..."
cd backend && npm install && cd ..

# Build the application
echo "Building the application..."
docker-compose build

echo "Initialization complete!"
echo "To start the application, run: docker-compose up -d"
