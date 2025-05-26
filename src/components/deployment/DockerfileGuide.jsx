import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DockerfileGuide() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dockerfile</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4">
          Copy this Dockerfile to your exported project:
        </p>
        <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md text-sm overflow-x-auto">
{`# Stage 1: Build the React frontend
FROM node:18-alpine as frontend-build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY public ./public
COPY src ./src
RUN npm run build

# Stage 2: Build the Node.js backend
FROM node:18-alpine as backend-build
WORKDIR /app
COPY server/package*.json ./
RUN npm install --production
COPY server/ ./

# Stage 3: Production environment
FROM node:18-alpine
WORKDIR /app

# Create necessary directories
RUN mkdir -p /data/compose /data/ssh/keys /data/logs /data/config

# Copy backend build
COPY --from=backend-build /app /app/server
# Copy frontend build
COPY --from=frontend-build /app/build /app/public

# Install serve to serve the frontend
RUN npm install -g serve

# Create a script to start both services
RUN echo '#!/bin/sh\\n\\
cd /app/server && node index.js & \\n\\
serve -s /app/public -l 3000\\n\\
wait' > /app/start.sh && chmod +x /app/start.sh

EXPOSE 3000 3001

# Set data directory environment variable
ENV DATA_DIR=/data

# Command to run the application
CMD ["/app/start.sh"]`}
        </pre>
      </CardContent>
    </Card>
  );
}