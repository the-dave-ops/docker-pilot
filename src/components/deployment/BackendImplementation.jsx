import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Terminal, Database, Shield, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function BackendImplementation() {
  const downloadBackendCode = () => {
    // Create a hidden download link for the ZIP file
    const a = document.createElement('a');
    a.href = "https://github.com/yourusername/dockerpilot-backend/archive/main.zip";
    a.download = "dockerpilot-backend.zip";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-4">
      <Alert className="mb-4">
        <AlertDescription>
          This guide provides you with the complete backend code needed to make your Docker Compose Manager functional.
          Copy these files to your exported project before building with Docker.
        </AlertDescription>
      </Alert>

      <div className="flex justify-center mb-6">
        <Button className="bg-blue-600" onClick={downloadBackendCode}>
          <Download className="mr-2 h-4 w-4" />
          Download Backend Code Package
        </Button>
      </div>

      <Tabs defaultValue="server">
        <TabsList>
          <TabsTrigger value="server">Server Setup</TabsTrigger>
          <TabsTrigger value="api">API Routes</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="auth">Authentication</TabsTrigger>
        </TabsList>

        <TabsContent value="server" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Main Server Files</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">1. Project Structure</h3>
                <p className="mb-2">After exporting your project, create this folder structure:</p>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`exported-project/
  ├── build/         # Your frontend code from Base44
  ├── server/        # Create this folder for backend code
  │   ├── api/
  │   ├── middlewares/
  │   ├── services/
  │   ├── utils/
  │   ├── index.js   # Main server file
  │   └── package.json
  ├── data/          # Data storage
  └── docker-compose.yml`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">2. server/package.json</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`{
  "name": "docker-pilot-backend",
  "version": "1.0.0",
  "description": "Backend for Docker Compose Manager",
  "main": "index.js",
  "scripts": {
    "start": "node index.js",
    "dev": "nodemon index.js"
  },
  "dependencies": {
    "bcrypt": "^5.1.0",
    "cors": "^2.8.5",
    "dotenv": "^16.0.3",
    "express": "^4.18.2",
    "js-yaml": "^4.1.0",
    "jsonwebtoken": "^9.0.0",
    "morgan": "^1.10.0",
    "node-ssh": "^13.0.1",
    "uuid": "^9.0.0",
    "winston": "^3.8.2"
  },
  "devDependencies": {
    "nodemon": "^2.0.22"
  }
}`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">3. server/index.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const fs = require('fs').promises;
const path = require('path');
const winston = require('winston');
require('dotenv').config();

// Import routes
const authRoutes = require('./api/auth');
const vmRoutes = require('./api/vms');
const projectRoutes = require('./api/projects');
const containerRoutes = require('./api/containers');
const envVarRoutes = require('./api/envvars');

// Setup logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ],
});

// Initialize app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// Data directories
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../data');
const COMPOSE_DIR = path.join(DATA_DIR, 'compose');
const SSH_DIR = path.join(DATA_DIR, 'ssh');
const LOGS_DIR = path.join(DATA_DIR, 'logs');
const CONFIG_DIR = path.join(DATA_DIR, 'config');

// Make data directories available globally
global.paths = {
  DATA_DIR,
  COMPOSE_DIR,
  SSH_DIR,
  LOGS_DIR,
  CONFIG_DIR
};

// Setup data directories
async function setupDirectories() {
  try {
    await Promise.all([
      fs.mkdir(COMPOSE_DIR, { recursive: true }),
      fs.mkdir(path.join(SSH_DIR, 'keys'), { recursive: true }),
      fs.mkdir(LOGS_DIR, { recursive: true }),
      fs.mkdir(CONFIG_DIR, { recursive: true })
    ]);
    logger.info('Data directories created successfully');
  } catch (error) {
    logger.error('Failed to create data directories', { error });
    throw error;
  }
}

// Routes
app.use('/login', authRoutes);
app.use('/api/vms', vmRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/containers', containerRoutes);
app.use('/api/envvars', envVarRoutes);

// Initialize server
async function startServer() {
  try {
    await setupDirectories();
    await initializeAdminUser();
    
    app.listen(PORT, () => {
      logger.info(\`Server running on port \${PORT}\`);
      console.log(\`Server running on port \${PORT}\`);
    });
  } catch (error) {
    logger.error('Server initialization failed', { error });
    console.error('Server initialization failed:', error);
    process.exit(1);
  }
}

// Create initial admin user if no users exist
async function initializeAdminUser() {
  try {
    const usersFilePath = path.join(CONFIG_DIR, 'users.json');
    try {
      const usersData = await fs.readFile(usersFilePath, 'utf8');
      const users = JSON.parse(usersData);
      if (users.length > 0) return; // Users already exist
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    // Create auth module
    const { hashPassword } = require('./utils/auth');
    const { v4: uuidv4 } = require('uuid');
    
    // Create admin user
    const adminUser = {
      id: uuidv4(),
      username: 'admin',
      password: await hashPassword('admin'),
      role: 'admin',
      full_name: 'Administrator',
      email: 'admin@example.com'
    };
    
    await fs.writeFile(usersFilePath, JSON.stringify([adminUser], null, 2));
    logger.info('Created initial admin user');
  } catch (error) {
    logger.error('Failed to create initial admin user', { error });
  }
}

startServer();`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>API Endpoints</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">1. server/api/auth.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const jwt = require('jsonwebtoken');
const { comparePassword } = require('../utils/auth');

router.post('/', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Read users from file
    const usersFilePath = path.join(global.paths.CONFIG_DIR, 'users.json');
    const usersData = await fs.readFile(usersFilePath, 'utf8').catch(() => '[]');
    const users = JSON.parse(usersData);
    
    // Find user
    const user = users.find(u => u.username === username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Check password
    const isValid = await comparePassword(password, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role }, 
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );
    
    // Return user info (without password)
    const { password: _, ...userInfo } = user;
    
    res.json({ token, user: userInfo });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

module.exports = router;`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">2. server/api/vms.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticate, requireRole } = require('../middlewares/auth');
const { testSSHConnection } = require('../services/ssh-service');

// Apply authentication to all routes
router.use(authenticate);

// GET /api/vms - List all VMs
router.get('/', async (req, res) => {
  try {
    const vmsFilePath = path.join(global.paths.CONFIG_DIR, 'vms.json');
    
    try {
      const vmsData = await fs.readFile(vmsFilePath, 'utf8');
      const vms = JSON.parse(vmsData);
      res.json(vms);
    } catch (err) {
      if (err.code === 'ENOENT') {
        return res.json([]);
      }
      throw err;
    }
  } catch (error) {
    console.error('Error retrieving VMs:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/vms - Create a new VM (admin only)
router.post('/', requireRole(['admin']), async (req, res) => {
  try {
    const vm = req.body;
    vm.id = uuidv4();
    
    const vmsFilePath = path.join(global.paths.CONFIG_DIR, 'vms.json');
    
    // Read existing VMs or create empty array
    let vms = [];
    try {
      const vmsData = await fs.readFile(vmsFilePath, 'utf8');
      vms = JSON.parse(vmsData);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    // Test SSH connection if credentials provided
    if (vm.username && (vm.password || vm.privateKey)) {
      try {
        await testSSHConnection(vm);
      } catch (sshError) {
        return res.status(400).json({ error: \`SSH connection failed: \${sshError.message}\` });
      }
    }
    
    // Add new VM
    vms.push(vm);
    
    // Save updated VMs list
    await fs.writeFile(vmsFilePath, JSON.stringify(vms, null, 2));
    
    res.status(201).json(vm);
  } catch (error) {
    console.error('Error creating VM:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/vms/:id - Update a VM (admin only)
router.put('/:id', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const updatedVM = req.body;
    
    const vmsFilePath = path.join(global.paths.CONFIG_DIR, 'vms.json');
    const vmsData = await fs.readFile(vmsFilePath, 'utf8');
    const vms = JSON.parse(vmsData);
    
    const vmIndex = vms.findIndex(vm => vm.id === id);
    if (vmIndex === -1) {
      return res.status(404).json({ error: 'VM not found' });
    }
    
    // Test SSH connection if credentials provided
    if (updatedVM.username && (updatedVM.password || updatedVM.privateKey)) {
      try {
        await testSSHConnection(updatedVM);
      } catch (sshError) {
        return res.status(400).json({ error: \`SSH connection failed: \${sshError.message}\` });
      }
    }
    
    vms[vmIndex] = { ...vms[vmIndex], ...updatedVM, id };
    
    await fs.writeFile(vmsFilePath, JSON.stringify(vms, null, 2));
    
    res.json(vms[vmIndex]);
  } catch (error) {
    console.error('Error updating VM:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/vms/:id - Delete a VM (admin only)
router.delete('/:id', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const vmsFilePath = path.join(global.paths.CONFIG_DIR, 'vms.json');
    const vmsData = await fs.readFile(vmsFilePath, 'utf8');
    const vms = JSON.parse(vmsData);
    
    const vmIndex = vms.findIndex(vm => vm.id === id);
    if (vmIndex === -1) {
      return res.status(404).json({ error: 'VM not found' });
    }
    
    // Check if VM has any projects
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    try {
      const projectsData = await fs.readFile(projectsFilePath, 'utf8');
      const projects = JSON.parse(projectsData);
      
      const hasProjects = projects.some(project => project.virtualMachineId === id);
      if (hasProjects) {
        return res.status(400).json({ error: 'Cannot delete VM with associated projects' });
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    // Delete VM
    const updatedVMs = vms.filter(vm => vm.id !== id);
    await fs.writeFile(vmsFilePath, JSON.stringify(updatedVMs, null, 2));
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting VM:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">3. server/api/projects.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticate, requireRole } = require('../middlewares/auth');
const { 
  startProject, 
  stopProject, 
  uploadComposeFile 
} = require('../services/docker-service');

// Apply authentication to all routes
router.use(authenticate);

// GET /api/projects - List all projects
router.get('/', async (req, res) => {
  try {
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    
    try {
      const projectsData = await fs.readFile(projectsFilePath, 'utf8');
      const projects = JSON.parse(projectsData);
      res.json(projects);
    } catch (err) {
      if (err.code === 'ENOENT') {
        return res.json([]);
      }
      throw err;
    }
  } catch (error) {
    console.error('Error retrieving projects:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/projects/:id - Get a specific project
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Load docker-compose file content
    try {
      const dockerComposeFilePath = path.join(global.paths.COMPOSE_DIR, project.id, 'docker-compose.yml');
      project.dockerComposeFile = await fs.readFile(dockerComposeFilePath, 'utf8');
    } catch (err) {
      console.warn(\`Docker compose file not found for project: \${id}\`, err);
    }
    
    res.json(project);
  } catch (error) {
    console.error('Error retrieving project:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/projects - Create a new project
router.post('/', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const project = req.body;
    project.id = uuidv4();
    project.lastUpdated = new Date().toISOString();
    
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    
    // Read existing projects or create empty array
    let projects = [];
    try {
      const projectsData = await fs.readFile(projectsFilePath, 'utf8');
      projects = JSON.parse(projectsData);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    // Create project directory
    const projectDir = path.join(global.paths.COMPOSE_DIR, project.id);
    await fs.mkdir(projectDir, { recursive: true });
    
    // Save docker-compose file
    if (project.dockerComposeFile) {
      await fs.writeFile(path.join(projectDir, 'docker-compose.yml'), project.dockerComposeFile);
    }
    
    // Add new project
    projects.push(project);
    
    // Save updated projects list
    await fs.writeFile(projectsFilePath, JSON.stringify(projects, null, 2));
    
    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/projects/:id - Update a project
router.put('/:id', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    const updatedProject = req.body;
    updatedProject.lastUpdated = new Date().toISOString();
    
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const projectIndex = projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Update docker-compose file if provided
    if (updatedProject.dockerComposeFile) {
      const dockerComposeFilePath = path.join(global.paths.COMPOSE_DIR, id, 'docker-compose.yml');
      await fs.writeFile(dockerComposeFilePath, updatedProject.dockerComposeFile);
      
      // If project is running, upload compose file to server
      if (projects[projectIndex].status === 'running') {
        try {
          await uploadComposeFile(projects[projectIndex], updatedProject.dockerComposeFile);
        } catch (uploadError) {
          console.error('Error uploading compose file:', uploadError);
        }
      }
    }
    
    // Update project
    projects[projectIndex] = { ...projects[projectIndex], ...updatedProject, id };
    
    await fs.writeFile(projectsFilePath, JSON.stringify(projects, null, 2));
    
    res.json(projects[projectIndex]);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/projects/:id - Delete a project
router.delete('/:id', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const projectIndex = projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Stop project if it's running
    if (projects[projectIndex].status === 'running') {
      try {
        await stopProject(projects[projectIndex]);
      } catch (stopError) {
        console.error('Error stopping project:', stopError);
      }
    }
    
    // Delete project directory
    const projectDir = path.join(global.paths.COMPOSE_DIR, id);
    await fs.rmdir(projectDir, { recursive: true }).catch(err => console.warn('Error removing project dir:', err));
    
    // Delete project from list
    const updatedProjects = projects.filter(p => p.id !== id);
    await fs.writeFile(projectsFilePath, JSON.stringify(updatedProjects, null, 2));
    
    // Delete containers associated with this project
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    try {
      const containersData = await fs.readFile(containersFilePath, 'utf8');
      const containers = JSON.parse(containersData);
      const updatedContainers = containers.filter(c => c.dockerProjectId !== id);
      await fs.writeFile(containersFilePath, JSON.stringify(updatedContainers, null, 2));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/projects/:id/start - Start a project
router.post('/:id/start', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const projectIndex = projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Start project
    await startProject(projects[projectIndex]);
    
    // Update project status
    projects[projectIndex].status = 'running';
    projects[projectIndex].lastUpdated = new Date().toISOString();
    
    await fs.writeFile(projectsFilePath, JSON.stringify(projects, null, 2));
    
    res.json({ status: 'success', message: 'Project started' });
  } catch (error) {
    console.error('Error starting project:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/projects/:id/stop - Stop a project
router.post('/:id/stop', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const projectIndex = projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Stop project
    await stopProject(projects[projectIndex]);
    
    // Update project status
    projects[projectIndex].status = 'stopped';
    projects[projectIndex].lastUpdated = new Date().toISOString();
    
    await fs.writeFile(projectsFilePath, JSON.stringify(projects, null, 2));
    
    // Update container status
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    try {
      const containersData = await fs.readFile(containersFilePath, 'utf8');
      const containers = JSON.parse(containersData);
      const updatedContainers = containers.map(container => {
        if (container.dockerProjectId === id) {
          return { ...container, status: 'stopped' };
        }
        return container;
      });
      await fs.writeFile(containersFilePath, JSON.stringify(updatedContainers, null, 2));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    res.json({ status: 'success', message: 'Project stopped' });
  } catch (error) {
    console.error('Error stopping project:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">4. server/api/containers.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { authenticate, requireRole } = require('../middlewares/auth');
const { 
  startContainer, 
  stopContainer, 
  restartContainer,
  getContainerLogs,
  executeShellCommand
} = require('../services/docker-service');

// Apply authentication to all routes
router.use(authenticate);

// GET /api/containers - List all containers
router.get('/', async (req, res) => {
  try {
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    
    try {
      const containersData = await fs.readFile(containersFilePath, 'utf8');
      const containers = JSON.parse(containersData);
      res.json(containers);
    } catch (err) {
      if (err.code === 'ENOENT') {
        return res.json([]);
      }
      throw err;
    }
  } catch (error) {
    console.error('Error retrieving containers:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/containers/:id/start - Start a container
router.post('/:id/start', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    const containersData = await fs.readFile(containersFilePath, 'utf8');
    const containers = JSON.parse(containersData);
    
    const container = containers.find(c => c.id === id);
    if (!container) {
      return res.status(404).json({ error: 'Container not found' });
    }
    
    // Get project
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === container.dockerProjectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Start container
    await startContainer(project, container);
    
    // Update container status
    container.status = 'running';
    
    const containerIndex = containers.findIndex(c => c.id === id);
    containers[containerIndex] = container;
    
    await fs.writeFile(containersFilePath, JSON.stringify(containers, null, 2));
    
    res.json({ status: 'success', message: 'Container started' });
  } catch (error) {
    console.error('Error starting container:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/containers/:id/stop - Stop a container
router.post('/:id/stop', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    const containersData = await fs.readFile(containersFilePath, 'utf8');
    const containers = JSON.parse(containersData);
    
    const container = containers.find(c => c.id === id);
    if (!container) {
      return res.status(404).json({ error: 'Container not found' });
    }
    
    // Get project
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === container.dockerProjectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Stop container
    await stopContainer(project, container);
    
    // Update container status
    container.status = 'stopped';
    
    const containerIndex = containers.findIndex(c => c.id === id);
    containers[containerIndex] = container;
    
    await fs.writeFile(containersFilePath, JSON.stringify(containers, null, 2));
    
    res.json({ status: 'success', message: 'Container stopped' });
  } catch (error) {
    console.error('Error stopping container:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/containers/:id/restart - Restart a container
router.post('/:id/restart', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    const containersData = await fs.readFile(containersFilePath, 'utf8');
    const containers = JSON.parse(containersData);
    
    const container = containers.find(c => c.id === id);
    if (!container) {
      return res.status(404).json({ error: 'Container not found' });
    }
    
    // Get project
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === container.dockerProjectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Update container status to restarting
    container.status = 'restarting';
    let containerIndex = containers.findIndex(c => c.id === id);
    containers[containerIndex] = container;
    await fs.writeFile(containersFilePath, JSON.stringify(containers, null, 2));
    
    // Restart container
    await restartContainer(project, container);
    
    // Update container status
    container.status = 'running';
    
    containerIndex = containers.findIndex(c => c.id === id);
    containers[containerIndex] = container;
    
    await fs.writeFile(containersFilePath, JSON.stringify(containers, null, 2));
    
    res.json({ status: 'success', message: 'Container restarted' });
  } catch (error) {
    console.error('Error restarting container:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/containers/:id/logs - Get container logs
router.get('/:id/logs', async (req, res) => {
  try {
    const { id } = req.params;
    const { lines = 100 } = req.query;
    
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    const containersData = await fs.readFile(containersFilePath, 'utf8');
    const containers = JSON.parse(containersData);
    
    const container = containers.find(c => c.id === id);
    if (!container) {
      return res.status(404).json({ error: 'Container not found' });
    }
    
    // Get project
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === container.dockerProjectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Get logs
    const logs = await getContainerLogs(project, container, lines);
    
    // Update container logs
    container.logs = logs;
    
    const containerIndex = containers.findIndex(c => c.id === id);
    containers[containerIndex] = container;
    
    await fs.writeFile(containersFilePath, JSON.stringify(containers, null, 2));
    
    res.json({ logs });
  } catch (error) {
    console.error('Error retrieving container logs:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/containers/:id/exec - Execute a command in a container
router.post('/:id/exec', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    const { command } = req.body;
    
    if (!command) {
      return res.status(400).json({ error: 'Command is required' });
    }
    
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    const containersData = await fs.readFile(containersFilePath, 'utf8');
    const containers = JSON.parse(containersData);
    
    const container = containers.find(c => c.id === id);
    if (!container) {
      return res.status(404).json({ error: 'Container not found' });
    }
    
    // Get project
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === container.dockerProjectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Execute command
    const result = await executeShellCommand(project, container, command);
    
    res.json({ output: result });
  } catch (error) {
    console.error('Error executing command in container:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">5. server/api/envvars.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { authenticate, requireRole } = require('../middlewares/auth');
const { updateProjectEnvFile } = require('../services/docker-service');

// Apply authentication to all routes
router.use(authenticate);

// GET /api/envvars/:projectId - Get environment variables for a project
router.get('/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const envVarsFilePath = path.join(global.paths.CONFIG_DIR, 'envvars.json');
    
    try {
      const envVarsData = await fs.readFile(envVarsFilePath, 'utf8');
      const envVars = JSON.parse(envVarsData);
      
      const projectEnvVars = envVars.filter(env => env.dockerProjectId === projectId);
      
      res.json(projectEnvVars);
    } catch (err) {
      if (err.code === 'ENOENT') {
        return res.json([]);
      }
      throw err;
    }
  } catch (error) {
    console.error('Error retrieving environment variables:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/envvars - Create an environment variable
router.post('/', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const envVar = req.body;
    envVar.id = uuidv4();
    
    const envVarsFilePath = path.join(global.paths.CONFIG_DIR, 'envvars.json');
    
    // Read existing env vars or create empty array
    let envVars = [];
    try {
      const envVarsData = await fs.readFile(envVarsFilePath, 'utf8');
      envVars = JSON.parse(envVarsData);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    // Add new env var
    envVars.push(envVar);
    
    // Save updated env vars list
    await fs.writeFile(envVarsFilePath, JSON.stringify(envVars, null, 2));
    
    // Update .env file for the project
    await updateProjectEnvFile(envVar.dockerProjectId);
    
    res.status(201).json(envVar);
  } catch (error) {
    console.error('Error creating environment variable:', error);
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/envvars/:id - Update an environment variable
router.put('/:id', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    const updatedEnvVar = req.body;
    
    const envVarsFilePath = path.join(global.paths.CONFIG_DIR, 'envvars.json');
    const envVarsData = await fs.readFile(envVarsFilePath, 'utf8');
    const envVars = JSON.parse(envVarsData);
    
    const envVarIndex = envVars.findIndex(env => env.id === id);
    if (envVarIndex === -1) {
      return res.status(404).json({ error: 'Environment variable not found' });
    }
    
    const projectId = envVars[envVarIndex].dockerProjectId;
    
    envVars[envVarIndex] = { ...envVars[envVarIndex], ...updatedEnvVar, id };
    
    await fs.writeFile(envVarsFilePath, JSON.stringify(envVars, null, 2));
    
    // Update .env file for the project
    await updateProjectEnvFile(projectId);
    
    res.json(envVars[envVarIndex]);
  } catch (error) {
    console.error('Error updating environment variable:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/envvars/:id - Delete an environment variable
router.delete('/:id', requireRole(['admin', 'user']), async (req, res) => {
  try {
    const { id } = req.params;
    
    const envVarsFilePath = path.join(global.paths.CONFIG_DIR, 'envvars.json');
    const envVarsData = await fs.readFile(envVarsFilePath, 'utf8');
    const envVars = JSON.parse(envVarsData);
    
    const envVar = envVars.find(env => env.id === id);
    if (!envVar) {
      return res.status(404).json({ error: 'Environment variable not found' });
    }
    
    const projectId = envVar.dockerProjectId;
    
    // Delete env var from list
    const updatedEnvVars = envVars.filter(env => env.id !== id);
    await fs.writeFile(envVarsFilePath, JSON.stringify(updatedEnvVars, null, 2));
    
    // Update .env file for the project
    await updateProjectEnvFile(projectId);
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting environment variable:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="services" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Service Implementations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">1. server/services/ssh-service.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const { NodeSSH } = require('node-ssh');
const winston = require('winston');
const fs = require('fs').promises;
const path = require('path');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ],
});

// SSH connection pool
const sshConnections = {};

async function getSSHConnection(vmId) {
  // If connection exists and is active, return it
  if (sshConnections[vmId] && sshConnections[vmId].isConnected()) {
    return sshConnections[vmId];
  }

  try {
    // Get VM details from database/file
    const vmDetails = await getVMDetails(vmId);
    
    const ssh = new NodeSSH();
    
    let connectConfig = {
      host: vmDetails.host,
      username: vmDetails.username || 'root',
    };
    
    // Use private key if provided
    if (vmDetails.privateKey) {
      connectConfig.privateKey = vmDetails.privateKey;
    }
    // Use password if provided and no private key
    else if (vmDetails.password) {
      connectConfig.password = vmDetails.password;
    }
    
    await ssh.connect(connectConfig);
    
    sshConnections[vmId] = ssh;
    logger.info(\`Connected to VM: \${vmDetails.name} (\${vmDetails.host})\`);
    return ssh;
  } catch (error) {
    logger.error(\`Failed to connect to VM: \${vmId}\`, { error });
    throw new Error(\`Connection to VM failed: \${error.message}\`);
  }
}

async function getVMDetails(vmId) {
  try {
    const vmsFilePath = path.join(global.paths.CONFIG_DIR, 'vms.json');
    
    try {
      const vmsData = await fs.readFile(vmsFilePath, 'utf8');
      const vms = JSON.parse(vmsData);
      
      const vm = vms.find(vm => vm.id === vmId);
      if (!vm) {
        throw new Error(\`VM with ID \${vmId} not found\`);
      }
      
      return vm;
    } catch (err) {
      if (err.code === 'ENOENT') {
        throw new Error('No virtual machines found');
      }
      throw err;
    }
  } catch (error) {
    logger.error(\`Error retrieving VM details: \${vmId}\`, { error });
    throw error;
  }
}

async function testSSHConnection(vmData) {
  try {
    const ssh = new NodeSSH();
    
    let connectConfig = {
      host: vmData.host,
      username: vmData.username || 'root',
    };
    
    // Use private key if provided
    if (vmData.privateKey) {
      connectConfig.privateKey = vmData.privateKey;
    }
    // Use password if provided and no private key
    else if (vmData.password) {
      connectConfig.password = vmData.password;
    }
    
    await ssh.connect(connectConfig);
    ssh.dispose();
    return true;
  } catch (error) {
    logger.error(\`SSH connection test failed: \${vmData.host}\`, { error });
    throw error;
  }
}

module.exports = {
  getSSHConnection,
  testSSHConnection,
};`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">2. server/services/docker-service.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const fs = require('fs').promises;
const path = require('path');
const yaml = require('js-yaml');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');
const { getSSHConnection } = require('./ssh-service');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ],
});

// Start a Docker Compose project
async function startProject(project) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Create project directory on VM if it doesn't exist
    await ssh.execCommand(\`mkdir -p \${project.path}\`);
    
    // Upload docker-compose file
    const dockerComposeFilePath = path.join(global.paths.COMPOSE_DIR, project.id, 'docker-compose.yml');
    const dockerComposeContent = await fs.readFile(dockerComposeFilePath, 'utf8');
    
    // Upload docker-compose file to VM
    await ssh.putFile(dockerComposeFilePath, \`\${project.path}/docker-compose.yml\`);
    
    // Upload .env file if it exists
    const envFilePath = path.join(global.paths.COMPOSE_DIR, project.id, '.env');
    try {
      const envFileContent = await fs.readFile(envFilePath, 'utf8');
      await ssh.putFile(envFilePath, \`\${project.path}/.env\`);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        logger.warn(\`.env file not found for project: \${project.id}\`);
      }
    }
    
    // Start docker-compose project
    const result = await ssh.execCommand('docker-compose up -d', { cwd: project.path });
    
    if (result.stderr && !result.stderr.includes('Creating') && !result.stderr.includes('Starting')) {
      throw new Error(result.stderr);
    }
    
    // Get list of containers
    await refreshContainers(project);
    
    return true;
  } catch (error) {
    logger.error(\`Error starting project: \${project.id}\`, { error });
    throw error;
  }
}

// Stop a Docker Compose project
async function stopProject(project) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Stop docker-compose project
    const result = await ssh.execCommand('docker-compose down', { cwd: project.path });
    
    if (result.stderr && !result.stderr.includes('Stopping') && !result.stderr.includes('Removing')) {
      throw new Error(result.stderr);
    }
    
    return true;
  } catch (error) {
    logger.error(\`Error stopping project: \${project.id}\`, { error });
    throw error;
  }
}

// Upload docker-compose file to VM
async function uploadComposeFile(project, content) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Create project directory on VM if it doesn't exist
    await ssh.execCommand(\`mkdir -p \${project.path}\`);
    
    // Create a temporary file
    const tmpFilePath = path.join(global.paths.COMPOSE_DIR, \`\${project.id}_tmp.yml\`);
    await fs.writeFile(tmpFilePath, content);
    
    // Upload to VM
    await ssh.putFile(tmpFilePath, \`\${project.path}/docker-compose.yml\`);
    
    // Clean up temporary file
    await fs.unlink(tmpFilePath);
    
    return true;
  } catch (error) {
    logger.error(\`Error uploading compose file: \${project.id}\`, { error });
    throw error;
  }
}

// Refresh containers for a project
async function refreshContainers(project) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Get list of containers
    const composePs = await ssh.execCommand('docker-compose ps -a', { cwd: project.path });
    if (composePs.stderr && !composePs.stderr.includes('warning')) {
      throw new Error(composePs.stderr);
    }
    
    // Parse the output to get container IDs
    const containerRows = composePs.stdout.split('\\n').slice(2).filter(Boolean);
    const containerIds = [];
    
    for (const row of containerRows) {
      const cells = row.split(/\\s{2,}/);
      if (cells.length >= 1) {
        const containerName = cells[0].trim();
        containerIds.push(containerName);
      }
    }
    
    const containers = [];
    
    // Get detailed information about each container
    for (const containerId of containerIds) {
      try {
        // Get container details
        const inspectCmd = await ssh.execCommand(\`docker inspect \${containerId}\`, { cwd: project.path });
        if (inspectCmd.stderr) {
          logger.warn(\`Error inspecting container \${containerId}: \${inspectCmd.stderr}\`);
          continue;
        }
        
        const details = JSON.parse(inspectCmd.stdout)[0];
        
        // Get service name from container labels
        const composeService = details.Config.Labels['com.docker.compose.service'] || '';
        
        // Get container logs (last 100 lines)
        const logsCmd = await ssh.execCommand(\`docker logs --tail 100 \${containerId}\`, { cwd: project.path });
        
        containers.push({
          id: uuidv4(),
          name: details.Name.replace(/^\\//,''),
          dockerProjectId: project.id,
          service: composeService,
          status: details.State.Running ? 'running' : 'stopped',
          image: details.Config.Image,
          ports: Object.keys(details.NetworkSettings.Ports || {}).map(port => {
            const mappings = details.NetworkSettings.Ports[port];
            if (mappings && mappings.length > 0) {
              return \`\${mappings[0].HostPort}:\${port.split('/')[0]}\`;
            }
            return \`<none>:\${port.split('/')[0]}\`;
          }),
          logs: logsCmd.stdout + logsCmd.stderr,
          createdAt: details.Created,
          inspectData: {
            id: details.Id,
            created: details.Created,
            path: details.Path,
            args: details.Args,
            state: details.State,
            mounts: details.Mounts,
            config: {
              hostname: details.Config.Hostname,
              domainname: details.Config.Domainname,
              user: details.Config.User,
              exposedPorts: details.Config.ExposedPorts,
              env: details.Config.Env,
              cmd: details.Config.Cmd,
              volumes: details.Config.Volumes,
              workingDir: details.Config.WorkingDir,
              entrypoint: details.Config.Entrypoint,
              labels: details.Config.Labels
            },
            networkSettings: {
              networks: details.NetworkSettings.Networks,
              ports: details.NetworkSettings.Ports,
              ipAddress: details.NetworkSettings.IPAddress
            }
          }
        });
      } catch (containerError) {
        logger.error(\`Error processing container \${containerId}\`, { containerError });
      }
    }
    
    // Save containers
    const containersFilePath = path.join(global.paths.CONFIG_DIR, 'containers.json');
    
    // Read existing containers or create empty array
    let existingContainers = [];
    try {
      const containersData = await fs.readFile(containersFilePath, 'utf8');
      existingContainers = JSON.parse(containersData);
      
      // Remove containers for this project
      existingContainers = existingContainers.filter(c => c.dockerProjectId !== project.id);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    // Add new containers
    const updatedContainers = [...existingContainers, ...containers];
    
    // Save updated containers list
    await fs.writeFile(containersFilePath, JSON.stringify(updatedContainers, null, 2));
    
    return containers;
  } catch (error) {
    logger.error(\`Error refreshing containers for project: \${project.id}\`, { error });
    throw error;
  }
}

// Start a container
async function startContainer(project, container) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Start container
    const result = await ssh.execCommand(\`docker-compose start \${container.service}\`, { cwd: project.path });
    
    if (result.stderr && !result.stderr.includes('Starting')) {
      throw new Error(result.stderr);
    }
    
    return true;
  } catch (error) {
    logger.error(\`Error starting container: \${container.id}\`, { error });
    throw error;
  }
}

// Stop a container
async function stopContainer(project, container) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Stop container
    const result = await ssh.execCommand(\`docker-compose stop \${container.service}\`, { cwd: project.path });
    
    if (result.stderr && !result.stderr.includes('Stopping')) {
      throw new Error(result.stderr);
    }
    
    return true;
  } catch (error) {
    logger.error(\`Error stopping container: \${container.id}\`, { error });
    throw error;
  }
}

// Restart a container
async function restartContainer(project, container) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Restart container
    const result = await ssh.execCommand(\`docker-compose restart \${container.service}\`, { cwd: project.path });
    
    if (result.stderr && !result.stderr.includes('Restarting')) {
      throw new Error(result.stderr);
    }
    
    return true;
  } catch (error) {
    logger.error(\`Error restarting container: \${container.id}\`, { error });
    throw error;
  }
}

// Get container logs
async function getContainerLogs(project, container, lines = 100) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Get container logs
    const result = await ssh.execCommand(\`docker-compose logs --tail=\${lines} \${container.service}\`, { cwd: project.path });
    
    return result.stdout + result.stderr;
  } catch (error) {
    logger.error(\`Error getting container logs: \${container.id}\`, { error });
    throw error;
  }
}

// Execute a command in a container
async function executeShellCommand(project, container, command) {
  try {
    // Connect to VM
    const ssh = await getSSHConnection(project.virtualMachineId);
    
    // Execute command
    const result = await ssh.execCommand(\`docker-compose exec -T \${container.service} \${command}\`, { cwd: project.path });
    
    return result.stdout + result.stderr;
  } catch (error) {
    logger.error(\`Error executing command in container: \${container.id}\`, { error });
    throw error;
  }
}

// Update project environment file
async function updateProjectEnvFile(projectId) {
  try {
    // Get project details
    const projectsFilePath = path.join(global.paths.CONFIG_DIR, 'projects.json');
    const projectsData = await fs.readFile(projectsFilePath, 'utf8');
    const projects = JSON.parse(projectsData);
    
    const project = projects.find(p => p.id === projectId);
    if (!project) {
      throw new Error('Project not found');
    }
    
    // Get environment variables for this project
    const envVarsFilePath = path.join(global.paths.CONFIG_DIR, 'envvars.json');
    
    let envVars = [];
    try {
      const envVarsData = await fs.readFile(envVarsFilePath, 'utf8');
      envVars = JSON.parse(envVarsData);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    
    const projectEnvVars = envVars.filter(env => env.dockerProjectId === projectId);
    
    // Group env vars by service
    const envVarsByService = {};
    
    projectEnvVars.forEach(env => {
      if (!envVarsByService[env.service]) {
        envVarsByService[env.service] =[];
      }
      
      envVarsByService[env.service].push(env);
    });
    
    // Create .env file content for global variables (service = 'global')
    let envFileContent = '# Global environment variables\\n';
    
    if (envVarsByService.global) {
      envVarsByService.global.forEach(env => {
        envFileContent += \`\${env.key}=\${env.value}\\n\`;
      });
    }
    
    // Add service-specific variables as docker-compose environment variables
    // This requires modifying the docker-compose.yml file
    const dockerComposeFilePath = path.join(global.paths.COMPOSE_DIR, projectId, 'docker-compose.yml');
    const dockerComposeContent = await fs.readFile(dockerComposeFilePath, 'utf8');
    
    // Parse docker-compose file
    const dockerCompose = yaml.load(dockerComposeContent);
    
    // Update services with their environment variables
    Object.keys(envVarsByService).forEach(service => {
      if (service !== 'global' && dockerCompose.services && dockerCompose.services[service]) {
        // Initialize environment array if it doesn't exist
        if (!dockerCompose.services[service].environment) {
          dockerCompose.services[service].environment = [];
        }
        
        // If environment is an object, convert to array
        if (!Array.isArray(dockerCompose.services[service].environment)) {
          const envObj = dockerCompose.services[service].environment;
          dockerCompose.services[service].environment = [];
          
          Object.keys(envObj).forEach(key => {
            dockerCompose.services[service].environment.push(\`\${key}=\${envObj[key]}\`);
          });
        }
        
        // Filter out existing variables that we're about to set
        const existingKeys = envVarsByService[service].map(env => env.key);
        dockerCompose.services[service].environment = dockerCompose.services[service].environment.filter(env => {
          const key = env.split('=')[0];
          return !existingKeys.includes(key);
        });
        
        // Add our environment variables
        envVarsByService[service].forEach(env => {
          dockerCompose.services[service].environment.push(\`\${env.key}=\${env.value}\`);
        });
      }
    });
    
    // Save updated docker-compose file
    await fs.writeFile(dockerComposeFilePath, yaml.dump(dockerCompose));
    
    // Save .env file
    const envFilePath = path.join(global.paths.COMPOSE_DIR, projectId, '.env');
    await fs.writeFile(envFilePath, envFileContent);
    
    // Upload files to VM if project is running
    if (project.status === 'running') {
      try {
        // Connect to VM
        const ssh = await getSSHConnection(project.virtualMachineId);
        
        // Upload docker-compose file
        await ssh.putFile(dockerComposeFilePath, \`\${project.path}/docker-compose.yml\`);
        
        // Upload .env file
        await ssh.putFile(envFilePath, \`\${project.path}/.env\`);
        
        logger.info(\`Updated environment files for project: \${projectId} on VM\`);
      } catch (error) {
        logger.error(\`Error uploading environment files to VM for project: \${projectId}\`, { error });
        throw error;
      }
    }
    
    return true;
  } catch (error) {
    logger.error(\`Error updating project env file: \${projectId}\`, { error });
    throw error;
  }
}

module.exports = {
  startProject,
  stopProject,
  uploadComposeFile,
  refreshContainers,
  startContainer,
  stopContainer,
  restartContainer,
  getContainerLogs,
  executeShellCommand,
  updateProjectEnvFile
};`}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="auth" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Authentication Components</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">1. server/middlewares/auth.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const path = require('path');

// Authenticate middleware - verifies JWT
function authenticate(req, res, next) {
  try {
    // Get token from header
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Attach user info to request
    req.user = decoded;
    
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Check role middleware - ensures user has required role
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
                <h3 className="font-medium mb-2">2. server/utils/auth.js</h3>
                <pre className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md text-sm overflow-x-auto">
{`const bcrypt = require('bcrypt');

// Hash a password
async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

// Compare a password with a hash
async function comparePassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

module.exports = {
  hashPassword,
  comparePassword
};`}
                </pre>
              </div>

              <div>
                <h3 className="font-medium mb-2">3. Instructions for Using Authentication</h3>
                <div className="space-y-2">
                  <p>The system includes three user roles:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Admin:</strong> Full access to add/edit VMs and all other features</li>
                    <li><strong>User:</strong> Can manage projects, containers, logs, but cannot add VMs</li>
                    <li><strong>Viewer:</strong> Read-only access to containers and logs</li>
                  </ul>

                  <p className="mt-4">By default, the system creates an admin user:</p>
                  <div className="bg-gray-100 dark:bg-gray-900 p-3 rounded-md">
                    <p><strong>Username:</strong> admin</p>
                    <p><strong>Password:</strong> admin</p>
                  </div>

                  <p className="mt-4 text-yellow-600">
                    <strong>Important:</strong> Change this password immediately after first login!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="mt-8 p-4 border rounded-md bg-gray-50 dark:bg-gray-800">
        <h3 className="font-medium text-lg mb-2">Implementing Backend Instructions</h3>
        <ol className="list-decimal pl-5 space-y-2">
          <li>After exporting your project from Base44, create a <code>server</code> directory</li>
          <li>Copy all the code snippets above to create the backend files</li>
          <li>Create a <code>.env</code> file in the project root with these variables:
            <pre className="bg-gray-100 dark:bg-gray-900 p-2 mt-1 rounded-md text-sm">
              PORT=3001
              JWT_SECRET=your-secure-secret-key
              DATA_DIR=/data
            </pre>
          </li>
          <li>Install Node.js dependencies: <code>cd server && npm install</code></li>
          <li>Use the provided Dockerfile to build and run your application</li>
        </ol>
      </div>
    </div>
  );
}