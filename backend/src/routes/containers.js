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
import { deployBitnamiComposeOnVM } from '../services/dockerService.js';

router.post('/deploy-bitnami', [
  body('appName').notEmpty().withMessage('App name is required'),
  body('projectName').notEmpty().withMessage('Project name is required'),
  body('vmName').notEmpty().withMessage('VM name is required'),
  body('composeUrl').isURL().withMessage('Compose URL is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { appName, projectName, vmName, composeUrl } = req.body;
    // Fetch the compose YAML
    const composeRes = await axios.get(composeUrl);
    const composeYAML = composeRes.data;
    // Deploy using service
    const result = await deployBitnamiComposeOnVM({ appName, projectName, vmName, composeYAML, user: req.user });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Error deploying Bitnami app:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
