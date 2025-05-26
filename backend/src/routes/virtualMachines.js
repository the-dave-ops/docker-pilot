import express from 'express';
import { body, param, validationResult } from 'express-validator';
import { VirtualMachine, Container, DockerProject } from '../models/index.js';
import { authenticate } from '../middleware/auth.js';
import { testSSHConnection, executeSSHCommand } from '../services/sshService.js';
import { ensureDockerInstalled } from '../services/dockerService.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Get all VMs for the current user
router.get('/', async (req, res) => {
  try {
    // Only select fields that are guaranteed to exist in the database
    const vms = await VirtualMachine.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']],
      attributes: [
        'id', 'name', 'host', 'port', 'username', 'status', 
        'lastConnection', 'userId', 'createdAt', 'updatedAt'
      ]
    });
    res.json(vms);
  } catch (error) {
    console.error('Error fetching VMs:', error);
    res.status(500).json({ message: 'Server error fetching VMs' });
  }
});

// Get a specific VM by ID
router.get('/:id', async (req, res) => {
  try {
    const vm = await VirtualMachine.findOne({
      where: { 
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!vm) {
      return res.status(404).json({ message: 'Virtual machine not found' });
    }

    res.json(vm);
  } catch (error) {
    console.error('Error fetching VM:', error);
    res.status(500).json({ message: 'Server error fetching VM' });
  }
});

// Create a new VM
router.post('/', [
  body('name').notEmpty().withMessage('Name is required'),
  body('host').notEmpty().withMessage('Host is required'),
  body('username').notEmpty().withMessage('Username is required'),
  body('port').optional().isInt({ min: 1, max: 65535 }).withMessage('Valid port is required')
], async (req, res) => {
  try {
    console.log('Received VM creation request:', JSON.stringify(req.body, null, 2));
    
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', JSON.stringify(errors.array(), null, 2));
      return res.status(400).json({ errors: errors.array() });
    }

    // Extract fields from request body
    const { 
      name, 
      host, 
      username, 
      password, 
      sshKey,
      port = 22,  // Default to port 22 if not provided
      description,
      status = 'unknown',
      operatingSystem
    } = req.body;

    // Ensure at least one authentication method is provided
    if (!password && !sshKey) {
      return res.status(400).json({ 
        message: 'Either password or SSH key must be provided for authentication' 
      });
    }

    // Create the VM with properly formatted data
    // Only store one authentication method - prefer SSH key if both are provided
    const authData = {};
    if (sshKey) {
      authData.sshKey = sshKey;
      // If SSH key is provided, don't store the password
      authData.password = null;
    } else if (password) {
      authData.password = password;
      authData.sshKey = null;
    }

    // Create a base object with required fields
    const vmData = {
      name,
      host,
      port,
      username,
      ...authData,
      status: status || 'offline',
      userId: req.user.id
    };

    // Only add description and operatingSystem if they exist in the model
    // This will be determined by the alter: true sync option
    try {
      // Check if the fields exist in the model
      const vmModel = VirtualMachine.getAttributes();
      if ('description' in vmModel) {
        vmData.description = description || '';
      }
      if ('operatingSystem' in vmModel) {
        vmData.operatingSystem = operatingSystem || '';
      }
    } catch (err) {
      console.log('Could not check model attributes, continuing with base fields only');
    }

    console.log('Creating VM with data:', JSON.stringify(vmData, null, 2));
    const vm = await VirtualMachine.create(vmData);

    res.status(201).json(vm);
  } catch (error) {
    console.error('Error creating VM:', error);
    res.status(500).json({ message: 'Server error creating VM', error: error.message });
  }
});

// Update a VM
router.put('/:id', [
  param('id').isUUID().withMessage('Invalid VM ID'),
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('host').optional().notEmpty().withMessage('Host cannot be empty'),
  body('port').optional().isInt({ min: 1, max: 65535 }).withMessage('Valid port is required'),
  body('username').optional().notEmpty().withMessage('Username cannot be empty')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the VM
    const vm = await VirtualMachine.findOne({
      where: { 
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!vm) {
      return res.status(404).json({ message: 'Virtual machine not found' });
    }

    // Handle authentication methods consistently
    const updateData = { ...req.body };
    
    // Only allow one authentication method - prefer SSH key if both are provided
    if ('sshKey' in updateData || 'password' in updateData) {
      if (updateData.sshKey) {
        // If SSH key is provided, don't store the password
        updateData.password = null;
      } else if (updateData.password) {
        // If only password is provided, clear the SSH key
        updateData.sshKey = null;
      }
    }
    
    console.log('Updating VM with data:', JSON.stringify(updateData, null, 2));
    
    // Update the VM
    await vm.update(updateData);

    // Return the updated VM without sensitive data
    res.json(vm);
  } catch (error) {
    console.error('Error updating VM:', error);
    res.status(500).json({ message: 'Server error updating VM' });
  }
});

// Delete a VM
router.delete('/:id', [
  param('id').isUUID().withMessage('Invalid VM ID')
], async (req, res) => {
  try {
    // Find the VM
    const vm = await VirtualMachine.findOne({
      where: { 
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!vm) {
      return res.status(404).json({ message: 'Virtual machine not found' });
    }

    // Delete the VM
    await vm.destroy();

    res.json({ message: 'Virtual machine deleted successfully' });
  } catch (error) {
    console.error('Error deleting VM:', error);
    res.status(500).json({ message: 'Server error deleting VM' });
  }
});

// Test connection to a VM
router.post('/:id/test-connection', [
  param('id').isUUID().withMessage('Invalid VM ID')
], async (req, res) => {
  try {
    // Find the VM
    const vm = await VirtualMachine.findOne({
      where: { 
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!vm) {
      return res.status(404).json({ message: 'Virtual machine not found' });
    }

    // Test SSH connection
    const result = await testSSHConnection(vm);
    
    // Update VM status based on connection result
    await vm.update({ 
      status: result.success ? 'online' : 'offline',
      lastConnection: new Date()
    });

    res.json(result);
  } catch (error) {
    console.error('Error testing VM connection:', error);
    res.status(500).json({ 
      success: false,
      vm_status: 'error',
      message: 'Server error testing VM connection'
    });
  }
});

// Scan a VM for containers
router.post('/:id/scan-containers', [
  param('id').isUUID().withMessage('Invalid VM ID')
], async (req, res) => {
  try {
    console.log(`Received request to scan containers for VM ${req.params.id}`);
    
    // Find the VM
    const vm = await VirtualMachine.findOne({
      where: { 
        id: req.params.id,
        userId: req.user.id
      }
    });

    if (!vm) {
      return res.status(404).json({ message: 'Virtual machine not found' });
    }

    // Check if VM is online
    if (vm.status !== 'online') {
      // Try to connect first
      const connectionResult = await testSSHConnection(vm);
      
      if (!connectionResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Virtual machine is not online. Please connect to it first.'
        });
      }
      
      // Update VM status
      await vm.update({ 
        status: 'online',
        lastConnection: new Date()
      });
    }

    // Scan for containers directly in the route handler
    console.log(`Scanning VM ${vm.name} for containers...`);
    
    // Ensure Docker is installed
    const dockerInstallResult = await ensureDockerInstalled(vm);
    if (!dockerInstallResult.success) {
      return res.status(400).json(dockerInstallResult);
    }
    
    // Get all containers
    const listCmd = 'docker ps -a --format "{{json .}}"';
    const listResult = await executeSSHCommand(vm, listCmd);
    
    if (listResult.code !== 0) {
      return res.status(400).json({
        success: false,
        message: `Failed to list containers: ${listResult.stderr}`
      });
    }
    
    // Parse container data
    let containerData = [];
    try {
      containerData = listResult.stdout.split('\n')
        .filter(line => line.trim())
        .map(line => JSON.parse(line));
    } catch (parseError) {
      console.error('Error parsing container data:', parseError, listResult.stdout);
      return res.status(400).json({
        success: false,
        message: `Error parsing container data: ${parseError.message}`
      });
    }
    
    console.log(`Found ${containerData.length} containers on VM ${vm.name}`);
    
    // Import containers into the database
    // First, get all projects for this VM
    const projects = await DockerProject.findAll({
      where: { vmId: vm.id }
    });
    
    // Create a default project if none exists
    let defaultProject = projects.find(p => p.name === 'Default');
    if (!defaultProject && projects.length > 0) {
      defaultProject = projects[0];
    }
    
    if (!defaultProject) {
      defaultProject = await DockerProject.create({
        name: 'Default',
        vmId: vm.id,
        path: '/var/lib/docker',
        created: new Date()
      });
    }
    
    // Process each container
    for (const containerInfo of containerData) {
      const name = containerInfo.Names || containerInfo.Name;
      const cleanName = name.replace(/^\//, ''); // Remove leading slash if present
      
      // Try to find an existing container with this name
      let container = await Container.findOne({
        where: { name: cleanName, vmId: vm.id }
      });
      
      const dockerId = containerInfo.ID;
      const containerCreated = !container;
      
      if (!container) {
        // Create a new container record
        container = await Container.create({
          name: cleanName,
          dockerId,
          vmId: vm.id,
          status: containerInfo.State || containerInfo.Status,
          image: containerInfo.Image,
          projectId: defaultProject.id,
          docker_project_id: defaultProject.id, // Add for backward compatibility
          created: new Date()
        });
        
        // If container exists but doesn't have a project, associate it with the default project
      } else if (!container.projectId) {
        await container.update({ projectId: defaultProject.id });
      }
      
      // Update container status
      if (!containerCreated) {
        await container.update({
          dockerId,
          status: containerInfo.State || containerInfo.Status,
          image: containerInfo.Image
        });
      }
    }
    
    const scanResult = {
      success: true,
      message: `Successfully scanned ${containerData.length} containers on VM ${vm.name}`
    };
    
    // If containers were found, fetch the imported containers from the database
    if (scanResult.success && containerData.length > 0) {
      try {
        // Get the containers from the database
        const { Container, DockerProject } = await import('../models/index.js');
        
        const containers = await Container.findAll({
          where: {
            '$dockerProject.vmId$': vm.id
          },
          include: [
            {
              model: DockerProject,
              as: 'dockerProject',
              attributes: ['id', 'name', 'path']
            }
          ],
          order: [['created', 'DESC']]
        });
        
        // Add containers to the result
        scanResult.importedContainers = containers;
        
        console.log(`Returning ${containers.length} imported containers for VM ${vm.name}`);
      } catch (dbError) {
        console.error('Error fetching imported containers:', dbError);
      }
    }
    
    res.json(scanResult);
  } catch (error) {
    console.error('Error scanning VM for containers:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error scanning VM for containers'
    });
  }
});

export default router;
