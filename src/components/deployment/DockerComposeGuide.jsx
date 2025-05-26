import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DockerComposeGuide() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>docker-compose.yml</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4">
          Copy this docker-compose.yml file to your exported project:
        </p>
        <pre className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md text-sm overflow-x-auto">
{`version: '3.8'

services:
  dockerpilot:
    build:
      context: .
    ports:
      - "3000:3000" # Frontend
      - "3001:3001" # Backend API
    volumes:
      # Mount configuration and data directories
      - dockerpilot-data:/data
      # For SSH keys from the host (optional)
      # - ./ssh:/data/ssh/keys:ro
    restart: unless-stopped
    environment:
      # Environment variables
      - NODE_ENV=production
      - REACT_APP_API_URL=http://localhost:3001/api
      - JWT_SECRET=your-secure-secret-key

# Define volumes to persist data
volumes:
  dockerpilot-data:
    driver: local`}
        </pre>
      </CardContent>
    </Card>
  );
}