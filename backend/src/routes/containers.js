import express from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { Container, DockerProject, VirtualMachine } from '../models/index.js';
import { authenticate } from '../middleware/auth.js';
import { 
  startContainer, 
  stopContainer, 
  restartContainer, 
  getContainerLogs, 
  getContainerStatus,
  executeCommand
} from '../services/dockerService.js';
import { createShellSession, executeShellCommand } from '../services/shellService.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Get all containers for the current user
router.get('/', [
  query('project_id').optional().isUUID().withMessage('Invalid project ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Get user's VMs
    const userVMs = await VirtualMachine.findAll({
      where: { userId: req.user.id },
      attributes: ['id']
    });
    
    const vmIds = userVMs.map(vm => vm.id);
    
    // Build query conditions
    let projectWhere = { vmId: vmIds };
    let containerWhere = {};
    
    // If project_id is provided, filter by it
    if (req.query.project_id && req.query.project_id !== 'all') {
      projectWhere.id = req.query.project_id;
    }
    
    // Get projects for the user
    const userProjects = await DockerProject.findAll({
      where: projectWhere,
      attributes: ['id']
    });
    
    const projectIds = userProjects.map(project => project.id);
    
    if (projectIds.length === 0) {
      return res.json([]);
    }
    
    containerWhere.projectId = projectIds;
    
    // Get containers
    const containers = await Container.findAll({
      where: containerWhere,
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          attributes: ['id', 'name', 'vmId'],
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              attributes: ['id', 'name', 'host']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(containers);
  } catch (error) {
    console.error('Error fetching containers:', error);
    res.status(500).json({ message: 'Server error fetching containers' });
  }
});

// Get a specific container by ID
router.get('/:id', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    res.json(container);
  } catch (error) {
    console.error('Error fetching container:', error);
    res.status(500).json({ message: 'Server error fetching container' });
  }
});

// Start a container
router.post('/:id/start', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Start the container
    const result = await startContainer(container);

    // Update container status
    if (result.success) {
      await container.update({ 
        status: 'running',
        lastStarted: new Date()
      });
    }

    res.json(result);
  } catch (error) {
    console.error('Error starting container:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error starting container'
    });
  }
});

// Stop a container
router.post('/:id/stop', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Stop the container
    const result = await stopContainer(container);

    // Update container status
    if (result.success) {
      await container.update({ status: 'stopped' });
    }

    res.json(result);
  } catch (error) {
    console.error('Error stopping container:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error stopping container'
    });
  }
});

// Restart a container
router.post('/:id/restart', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Restart the container
    const result = await restartContainer(container);

    // Update container status
    if (result.success) {
      await container.update({ 
        status: 'running',
        lastStarted: new Date()
      });
    }

    res.json(result);
  } catch (error) {
    console.error('Error restarting container:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error restarting container'
    });
  }
});

// Get container logs
router.get('/:id/logs', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Get container logs
    const result = await getContainerLogs(container);

    // Return the logs in the expected format
    res.json({ 
      success: result.success,
      logs: result.logs || 'No logs available' 
    });
  } catch (error) {
    console.error('Error getting container logs:', error);
    res.status(500).json({ 
      logs: 'Error retrieving logs: ' + error.message
    });
  }
});

// Get container status
router.get('/:id/status', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Get container status
    const status = await getContainerStatus(container);

    // Update container status in database
    if (status && status.State && status.State.Status) {
      await container.update({ status: status.State.Status });
    }

    res.json(status);
  } catch (error) {
    console.error('Error getting container status:', error);
    res.status(500).json({ 
      State: { Status: 'error' },
      message: 'Error retrieving status: ' + error.message
    });
  }
});

// Create a shell session in a container
router.post('/:id/shell', [
  param('id').isUUID().withMessage('Invalid container ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Create shell session using our specialized shell service
    const result = await createShellSession(container);

    res.json(result);
  } catch (error) {
    console.error('Error creating shell session:', error);
    res.status(500).json({ 
      success: false,
      stdout: '',
      stderr: `Shell session error: ${error.message}`,
      code: 1
    });
  }
});

// Execute command in container
router.post('/:id/exec', [
  param('id').isUUID().withMessage('Invalid container ID'),
  body('command').notEmpty().withMessage('Command is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the container and ensure it belongs to a project on a VM owned by the user
    const container = await Container.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: DockerProject,
          as: 'dockerProject',
          include: [
            {
              model: VirtualMachine,
              as: 'virtualMachine',
              where: { userId: req.user.id }
            }
          ]
        }
      ]
    });

    if (!container) {
      return res.status(404).json({ message: 'Container not found' });
    }

    // Check if this is a shell command (from an existing shell session)
    const isShellCommand = req.body.isShellCommand === true;
    
    // Execute command
    const result = await executeCommand(container, req.body.command, isShellCommand);
    
    // For shell commands, we need to format the response differently
    if (isShellCommand) {
      // Add a prompt character to the stdout
      result.prompt = '$ ';
    }

    res.json(result);
  } catch (error) {
    console.error('Error executing command in container:', error);
    res.status(500).json({ 
      success: false,
      stdout: '',
      stderr: 'Error executing command: ' + error.message,
      code: 1
    });
  }
});

// Deploy a Bitnami app by fetching its compose file and deploying to a VM
import axios from 'axios';
import https from 'https';
import { promisify } from 'util';
import { exec } from 'child_process';
const execAsync = promisify(exec);
import { deployBitnamiComposeOnVM } from '../services/dockerService.js';

// Helper function to fetch content with curl as a fallback
async function fetchWithCurlFallback(url) {
  try {
    console.log(`Attempting to fetch with curl: ${url}`);
    const { stdout, stderr } = await execAsync(`curl -sSL "${url}"`);
    if (stderr) console.error('Curl stderr:', stderr);
    return stdout;
  } catch (error) {
    console.error('Curl fetch failed:', error);
    throw error;
  }
}

// Log current environment and SSL settings
console.log('Environment:', {
  NODE_ENV: process.env.NODE_ENV,
  NODE_TLS_REJECT_UNAUTHORIZED: process.env.NODE_TLS_REJECT_UNAUTHORIZED,
  NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS,
  SSL_CERT_FILE: process.env.SSL_CERT_FILE,
  SSL_CERT_DIR: process.env.SSL_CERT_DIR
});

// SSL/TLS configuration
console.log('SSL/TLS Configuration:', {
  NODE_ENV: process.env.NODE_ENV,
  NODE_TLS_REJECT_UNAUTHORIZED: process.env.NODE_TLS_REJECT_UNAUTHORIZED,
  NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS,
  SSL_CERT_FILE: process.env.SSL_CERT_FILE,
  SSL_CERT_DIR: process.env.SSL_CERT_DIR
});

// Set default rejectUnauthorized based on environment
const isDevelopment = process.env.NODE_ENV === 'development';
const rejectUnauthorized = process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0';

console.log(`SSL Certificate Verification: ${rejectUnauthorized ? 'ENABLED' : 'DISABLED'}`);

// Load system CA certificates if available
let caCerts = [];
if (process.env.NODE_EXTRA_CA_CERTS) {
  try {
    const fs = await import('fs');
    caCerts = [fs.readFileSync(process.env.NODE_EXTRA_CA_CERTS)];
    console.log(`Loaded CA certificates from: ${process.env.NODE_EXTRA_CA_CERTS}`);
  } catch (error) {
    console.warn('Failed to load additional CA certificates:', error.message);
  }
}

// Create a simple HTTPS agent with configurable SSL verification
const createHttpsAgent = () => {
  const agentOptions = {
    rejectUnauthorized: rejectUnauthorized,
    timeout: 30000,
    keepAlive: true,
    // Enable debug logging in development
    enableTrace: isDevelopment,
    // Use custom CA certificates if available
    ca: caCerts.length > 0 ? caCerts : undefined
  };

  console.log('Creating HTTPS agent with options:', {
    rejectUnauthorized: agentOptions.rejectUnauthorized,
    ca: agentOptions.ca ? `[${agentOptions.ca.length} CA certificates]` : 'using system default'
  });

  return new https.Agent(agentOptions);
};

// Create axios instance with our custom agent
const devAxios = axios.create({
  httpsAgent: createHttpsAgent(),
  // Add timeout at request level too
  timeout: 30000
});

// Add request interceptor for better logging
devAxios.interceptors.request.use(
  config => {
    console.log(`Request: ${config.method?.toUpperCase()} ${config.url}`);
    console.log('Request headers:', config.headers);
    return config;
  },
  error => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
devAxios.interceptors.response.use(
  response => {
    console.log(`Response: ${response.status} ${response.statusText}`);
    return response;
  },
  async error => {
    const originalRequest = error.config;
    
    // Log detailed error info
    console.error('Response error:', {
      url: originalRequest?.url,
      method: originalRequest?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      code: error.code,
      message: error.message,
      stack: error.stack,
      responseData: error.response?.data
    });

    // If we get an SSL error, try with curl as a fallback
    if (error.code === 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY' || 
        error.code === 'CERT_HAS_EXPIRED' ||
        error.code === 'SELF_SIGNED_CERT_IN_CHAIN') {
      try {
        console.log('Attempting fallback to curl due to SSL error');
        const data = await fetchWithCurlFallback(originalRequest.url);
        return { ...error.response, data };
      } catch (curlError) {
        console.error('Curl fallback failed:', curlError);
      }
    }

    return Promise.reject(error);
  }
);

// Helper function to fetch with retries
async function fetchWithRetry(url, options = {}, maxRetries = 3, delay = 1000) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt} to fetch ${url}`);
      const response = await devAxios.get(url, {
        ...options,
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Expires': '0',
          ...options.headers
        },
        timeout: 15000
      });
      
      if (!response.data) {
        throw new Error('Received empty response from URL');
      }
      
      return response;
    } catch (error) {
      lastError = error;
      console.error(`Attempt ${attempt} failed:`, error.message);
      
      if (attempt < maxRetries) {
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        // Exponential backoff
        delay *= 2;
      }
    }
  }
  
  throw lastError || new Error('Max retries reached');
}

router.post('/deploy-bitnami', [
  body('appName').notEmpty().withMessage('App name is required'),
  body('projectName').notEmpty().withMessage('Project name is required'),
  body('vmName').notEmpty().withMessage('VM name is required'),
  body('composeContent').notEmpty().withMessage('Compose content is required'),
  // Keep composeUrl for backward compatibility
  body('composeUrl').optional().isURL().withMessage('Compose URL must be a valid URL'),
], async (req, res) => {
  const startTime = Date.now();
  const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  console.log(`[${requestId}] Starting deployment request`, {
    appName: req.body.appName,
    projectName: req.body.projectName,
    vmName: req.body.vmName,
    composeUrl: req.body.composeUrl,
    userId: req.user?.id
  });
  
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error(`[${requestId}] Validation failed:`, errors.array());
      return res.status(400).json({ 
        success: false, 
        requestId,
        errors: errors.array() 
      });
    }
    
    const { appName, projectName, vmName, composeUrl, composeContent } = req.body;
    
    // Use the provided compose content directly
    const composeYAML = composeContent;
    console.log(`[${requestId}] Using provided compose content (${composeYAML.length} bytes)`);
    
    // Log basic info about the compose file
    const composeLines = composeYAML.split('\n');
    console.log(`[${requestId}] Compose file preview (first 10 lines):`, 
      composeLines.slice(0, 10).join('\n') + 
      (composeLines.length > 10 ? '\n...' : '')
    );
    
    // Deploy using service
    console.log(`[${requestId}] Starting deployment to VM: ${vmName}`);
    const result = await deployBitnamiComposeOnVM({ 
      appName, 
      projectName, 
      vmName, 
      composeYAML, 
      user: req.user 
    });
    
    const duration = Date.now() - startTime;
    console.log(`[${requestId}] Deployment completed in ${duration}ms`, { success: true });
    
    res.json({ 
      success: true, 
      requestId,
      durationMs: duration,
      result 
    });
  } catch (error) {
    console.error('Error deploying Bitnami app:', {
      error: error.toString(),
      message: error.message,
      stack: error.stack,
      code: error.code,
      config: error.config ? {
        url: error.config.url,
        method: error.config.method,
        headers: error.config.headers,
        data: error.config.data
      } : undefined,
      response: error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        headers: error.response.headers,
        data: error.response.data
      } : undefined
    });
    
    const errorMessage = error.response 
      ? `HTTP ${error.response.status}: ${error.response.statusText}`
      : error.message || 'Unknown error during deployment';
      
    res.status(500).json({ 
      success: false, 
      message: `Failed to deploy app: ${errorMessage}`,
      details: {
        code: error.code,
        syscall: error.syscall,
        hostname: error.hostname,
        response: error.response?.data || null
      }
    });
  }
});

export default router;
