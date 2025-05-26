import express from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { DockerProject, VirtualMachine } from '../models/index.js';
import { authenticate } from '../middleware/auth.js';
import { deployProject, stopProject, syncContainers } from '../services/dockerService.js';

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticate);

// Get all projects for the current user
router.get('/', [
  query('vm_id').optional().isUUID().withMessage('Invalid VM ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Build query conditions
    const where = {};
    
    // If vm_id is provided, filter by it
    if (req.query.vm_id && req.query.vm_id !== 'all') {
      // First verify the VM belongs to the user
      const vm = await VirtualMachine.findOne({
        where: { 
          id: req.query.vm_id,
          userId: req.user.id
        }
      });
      
      if (!vm) {
        return res.status(404).json({ message: 'Virtual machine not found' });
      }
      
      where.vmId = req.query.vm_id;
    } else {
      // If no vm_id, get all projects for VMs owned by the user
      const userVMs = await VirtualMachine.findAll({
        where: { userId: req.user.id },
        attributes: ['id']
      });
      
      const vmIds = userVMs.map(vm => vm.id);
      where.vmId = vmIds;
    }

    // Get projects
    const projects = await DockerProject.findAll({
      where,
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          attributes: ['id', 'name', 'host', 'status']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ message: 'Server error fetching projects' });
  }
});

// Get a specific project by ID
router.get('/:id', [
  param('id').isUUID().withMessage('Invalid project ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the project and ensure it belongs to a VM owned by the user
    const project = await DockerProject.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          where: { userId: req.user.id },
          attributes: ['id', 'name', 'host', 'status']
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ message: 'Server error fetching project' });
  }
});

// Create a new project
router.post('/', [
  body('name').notEmpty().withMessage('Name is required'),
  body('vmId').isUUID().withMessage('Valid VM ID is required'),
  body('path').notEmpty().withMessage('Path is required'),
  body('description').optional(),
  body('composeFile').optional(),
  body('files').optional().isArray().withMessage('Files must be an array')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Verify the VM belongs to the user
    const vm = await VirtualMachine.findOne({
      where: { 
        id: req.body.vmId,
        userId: req.user.id
      }
    });
    
    if (!vm) {
      return res.status(404).json({ message: 'Virtual machine not found' });
    }

    // Create the project
    const project = await DockerProject.create({
      name: req.body.name,
      description: req.body.description,
      path: req.body.path,
      vmId: req.body.vmId,
      composeFile: req.body.composeFile,
      status: 'stopped'
    });
    
    // If files were included, save them to the project directory
    if (req.body.files && req.body.files.length > 0) {
      try {
        // Deploy the project with files
        const deployResult = await deployProject(project, vm, req.body.files);
        if (!deployResult.success) {
          console.warn(`Project created but file deployment had issues: ${deployResult.message}`);
        }
      } catch (fileError) {
        console.error('Error saving project files:', fileError);
        // We don't fail the request if file saving fails, just log it
      }
    }

    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ message: 'Server error creating project' });
  }
});

// Update a project
router.put('/:id', [
  param('id').isUUID().withMessage('Invalid project ID'),
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('path').optional().notEmpty().withMessage('Path cannot be empty'),
  body('description').optional(),
  body('composeFile').optional(),
  body('files').optional().isArray().withMessage('Files must be an array')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the project and ensure it belongs to a VM owned by the user
    const project = await DockerProject.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          where: { userId: req.user.id }
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Update the project
    await project.update(req.body);
    
    // If files were included, save them to the project directory
    if (req.body.files && req.body.files.length > 0) {
      try {
        // Deploy the project with files
        const deployResult = await deployProject(project, project.virtualMachine, req.body.files);
        if (!deployResult.success) {
          console.warn(`Project updated but file deployment had issues: ${deployResult.message}`);
        }
      } catch (fileError) {
        console.error('Error saving project files:', fileError);
        // We don't fail the request if file saving fails, just log it
      }
    }

    res.json(project);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ message: 'Server error updating project' });
  }
});

// Delete a project
router.delete('/:id', [
  param('id').isUUID().withMessage('Invalid project ID')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the project and ensure it belongs to a VM owned by the user
    const project = await DockerProject.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          where: { userId: req.user.id }
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Delete the project
    await project.destroy();

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ message: 'Server error deleting project' });
  }
});

// Deploy a project
router.post('/:id/deploy', [
  param('id').isUUID().withMessage('Invalid project ID')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the project and ensure it belongs to a VM owned by the user
    const project = await DockerProject.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          where: { userId: req.user.id }
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Deploy the project
    const result = await deployProject(project);

    // Update project status
    if (result.success) {
      await project.update({ 
        status: 'running',
        lastDeployed: new Date()
      });
    }

    res.json(result);
  } catch (error) {
    console.error('Error deploying project:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error deploying project'
    });
  }
});

// Stop a project
router.post('/:id/stop', [
  param('id').isUUID().withMessage('Invalid project ID')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the project and ensure it belongs to a VM owned by the user
    const project = await DockerProject.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          where: { userId: req.user.id }
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Stop the project
    const result = await stopProject(project);

    // Update project status
    if (result.success) {
      await project.update({ status: 'stopped' });
    }

    res.json(result);
  } catch (error) {
    console.error('Error stopping project:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error stopping project'
    });
  }
});

// Sync containers for a project
router.post('/:id/sync-containers', [
  param('id').isUUID().withMessage('Invalid project ID')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Find the project and ensure it belongs to a VM owned by the user
    const project = await DockerProject.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: VirtualMachine,
          as: 'virtualMachine',
          where: { userId: req.user.id }
        }
      ]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Sync containers
    const result = await syncContainers(project);

    res.json(result);
  } catch (error) {
    console.error('Error syncing containers:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error syncing containers'
    });
  }
});

export default router;
