import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Terminal, Database, Shield, Code } from "lucide-react";
import DeploymentInfo from "../components/deployment/DeploymentInfo";
import BackendImplementation from "../components/deployment/BackendImplementation";
import DockerfileGuide from "../components/deployment/DockerfileGuide";
import DockerComposeGuide from "../components/deployment/DockerComposeGuide";

export default function Deployment() {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold flex items-center">
        <FileText className="w-6 h-6 mr-2 text-blue-500" />
        Production Deployment Guide
      </h2>
      <p className="text-gray-500 dark:text-gray-400">
        Instructions for deploying DockerPilot in a production environment
      </p>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="code">Backend Code</TabsTrigger>
          <TabsTrigger value="build">Build Files</TabsTrigger>
          <TabsTrigger value="auth">Authentication</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="mt-4">
          <DeploymentInfo />
        </TabsContent>
        
        <TabsContent value="code" className="mt-4">
          <BackendImplementation />
        </TabsContent>
        
        <TabsContent value="build" className="space-y-4 mt-4">
          <DockerfileGuide />
          <DockerComposeGuide />
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Code className="w-5 h-5 mr-2" />
                Build & Deployment Steps
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal pl-5 space-y-2">
                <li>Export this project from Base44</li>
                <li>Create a <code>server/</code> directory with all the backend files</li>
                <li>Copy the Dockerfile and docker-compose.yml to the root directory</li>
                <li>Create a <code>.env</code> file with your JWT secret and other variables</li>
                <li>Build the Docker image: <code>docker-compose build</code></li>
                <li>Start the application: <code>docker-compose up -d</code></li>
                <li>Access the interface at <code>http://localhost:3000</code></li>
                <li>Log in with default credentials (username: admin, password: admin)</li>
                <li>Add your first virtual machine and start managing containers!</li>
              </ol>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="auth" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Authentication Implementation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                To implement the role-based authentication system:
              </p>

              <div className="space-y-4">
                <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md border">
                  <h4 className="font-medium mb-2">1. User Role Definition</h4>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Admin:</strong> Full access to add/edit VMs and all other features</li>
                    <li><strong>User:</strong> Can manage projects, containers, logs, but cannot add VMs</li>
                    <li><strong>Viewer:</strong> Read-only access to containers and logs</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-medium mb-2">2. Backend Authentication Implementation</h4>
                  <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md border text-sm">
{`// server/middlewares/auth.js
const jwt = require('jsonwebtoken');
const { readFileSync } = require('fs');
const path = require('path');

const userFilePath = path.join(process.env.DATA_DIR, 'config', 'users.json');

function authenticate(req, res, next) {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach user info to request
    req.user = decoded;
    
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
}

module.exports = { authenticate, requireRole };`}
                  </pre>
                </div>

                <div>
                  <h4 className="font-medium mb-2">3. API Implementation Example</h4>
                  <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md border text-sm">
{`// server/api/vms.js
const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middlewares/auth');
const vmService = require('../services/vm-service');

// All VM routes require authentication
router.use(authenticate);

// GET /api/vms - List all VMs
// All authenticated users can view VMs
router.get('/', async (req, res) => {
  try {
    const vms = await vmService.listVMs();
    res.json(vms);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vms - Add a new VM
// Only admins can add VMs
router.post('/', requireRole(['admin']), async (req, res) => {
  try {
    const vm = await vmService.createVM(req.body);
    res.status(201).json(vm);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="security" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="w-5 h-5 mr-2" />
                Security Considerations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                When deploying DockerPilot in a production environment, consider these security precautions:
              </p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium">SSH Security:</h4>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Use SSH keys instead of passwords whenever possible</li>
                    <li>Use separate SSH keys for different VMs</li>
                    <li>Set proper file permissions (600) for SSH keys</li>
                    <li>Consider using SSH certificates for enterprise deployments</li>
                  </ul>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-medium">API Security:</h4>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Use HTTPS with proper TLS certificates</li>
                    <li>Set up a strong JWT secret</li>
                    <li>Implement token expiration and refresh mechanisms</li>
                    <li>Implement rate limiting</li>
                    <li>Add IP restrictions if applicable</li>
                  </ul>
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-medium">Data Security:</h4>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Encrypt sensitive values in environment variables</li>
                    <li>Implement regular backups of the data directory</li>
                    <li>Use volume encryption for sensitive data</li>
                    <li>Store passwords using strong hashing algorithms (bcrypt)</li>
                  </ul>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Example NGINX Configuration with HTTPS</h4>
                  <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md border text-sm">
{`server {
    listen 443 ssl;
    server_name dockerpilot.yourdomain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers 'ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384';
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header X-XSS-Protection "1; mode=block";
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}