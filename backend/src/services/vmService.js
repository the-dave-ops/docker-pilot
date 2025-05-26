import { executeSSHCommand } from './sshService.js';
import { Container, DockerProject } from '../models/index.js';
import { ensureDockerInstalled } from './dockerService.js';

// Scan a VM for containers and import them into the database
export const scanVMContainers = async (vm) => {
  try {
    console.log(`Scanning VM ${vm.name} for containers...`);
    
    // Ensure Docker is installed
    const dockerInstallResult = await ensureDockerInstalled(vm);
    if (!dockerInstallResult.success) {
      return dockerInstallResult;
    }
    
    // Get all containers
    const listCmd = 'docker ps -a --format "{{json .}}"';
    const listResult = await executeSSHCommand(vm, listCmd);
    
    if (listResult.code !== 0) {
      return {
        success: false,
        message: `Failed to list containers: ${listResult.stderr}`
      };
    }
    
    // Parse container data
    let containerData = [];
    try {
      containerData = listResult.stdout.split('\n')
        .filter(line => line.trim())
        .map(line => JSON.parse(line));
    } catch (parseError) {
      console.error('Error parsing container data:', parseError, listResult.stdout);
      return {
        success: false,
        message: `Error parsing container data: ${parseError.message}`
      };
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
    
    return {
      success: true,
      message: `Successfully scanned ${containerData.length} containers on VM ${vm.name}`
    };
  } catch (error) {
    console.error('Error scanning VM containers:', error);
    return {
      success: false,
      message: `Error scanning containers: ${error.message}`
    };
  }
};
