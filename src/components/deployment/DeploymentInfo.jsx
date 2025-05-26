import React from 'react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

export default function DeploymentInfo() {
  return (
    <div className="space-y-4">
      <Alert variant="warning" className="bg-yellow-50 border-yellow-200 dark:bg-yellow-900 dark:border-yellow-800">
        <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
        <AlertDescription className="text-yellow-600 dark:text-yellow-400">
          To make this application production-ready, you'll need to implement the backend service and deployment configuration after exporting the project.
        </AlertDescription>
      </Alert>
      
      <div className="p-4 border rounded-md bg-white dark:bg-gray-800">
        <h3 className="font-medium text-lg mb-2">Export & Deployment Process</h3>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Export this frontend project from Base44 to a local repository</li>
          <li>Add the backend implementation with Node.js/Express</li>
          <li>Set up Docker and docker-compose files</li>
          <li>Configure proper data storage with volumes</li>
          <li>Implement authentication with role-based access</li>
        </ol>
      </div>
      
      <div className="p-4 border rounded-md bg-white dark:bg-gray-800">
        <h3 className="font-medium text-lg mb-2">Data Structure</h3>
        <p className="mb-2">The application should use the following data structure:</p>
        <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded text-sm overflow-x-auto">
{`/data/
  ├── compose/          # All docker-compose files organized by project ID
  ├── ssh/keys/         # SSH keys for VM access
  ├── logs/             # Container and application logs  
  └── config/           # Application configuration
      ├── vms.json      # Virtual machines configuration
      ├── projects.json # Docker projects
      ├── containers.json # Container information
      ├── users.json    # User accounts with role information
      └── envvars.json  # Environment variables`}
        </pre>
      </div>
      
      <div className="p-4 border rounded-md bg-white dark:bg-gray-800">
        <h3 className="font-medium text-lg mb-2">GitHub & Docker Setup</h3>
        <p>Follow these steps to set up a GitHub repository and Docker build:</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Create a new GitHub repository</li>
          <li>Push the exported code to the repository</li>
          <li>Add the backend code and Docker configuration files</li>
          <li>Set up GitHub Actions for automated builds (optional)</li>
          <li>Build with Docker: <code>docker-compose build</code></li>
          <li>Run in production: <code>docker-compose up -d</code></li>
          <li>Set up reverse proxy with NGINX for HTTPS</li>
        </ol>
      </div>
    </div>
  );
}