import { executeSSHCommand } from './sshService.js';
import { VirtualMachine, Container, DockerProject } from '../models/index.js';

// Deploy a Bitnami app using a compose YAML on a VM by name
export const deployBitnamiComposeOnVM = async ({ appName, projectName, vmName, composeYAML, user }) => {
  try {
    // Find VM by name and user
    const vm = await VirtualMachine.findOne({ where: { name: vmName, userId: user.id } });
    if (!vm) {
      throw new Error(`VM '${vmName}' not found for user`);
    }
    // Ensure Docker and Compose are installed
    const dockerInstallResult = await ensureDockerInstalled(vm);
    if (!dockerInstallResult.success) {
      return dockerInstallResult;
    }
    // Create a new project in DB with path under ~/docker-hub-projects
    const projectPath = `docker-hub-projects/${projectName.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    let project = await DockerProject.findOne({ where: { name: projectName, vmId: vm.id } });
    if (!project) {
      project = await DockerProject.create({
        name: projectName,
        vmId: vm.id,
        path: projectPath,
        composeFile: composeYAML,
        created: new Date()
      });
    } else {
      // Update compose file if project exists
      await project.update({ composeFile: composeYAML });
    }
    // Create directory on VM under the home directory
    await executeSSHCommand(vm, `mkdir -p ~/${projectPath}`);
    // Write compose YAML to VM in the project directory
    const writeComposeCmd = `cat > ~/${projectPath}/docker-compose.yml << 'EOL'
${composeYAML}
EOL`;
    await executeSSHCommand(vm, writeComposeCmd);
    // Deploy with Docker Compose from the home directory
    let deployResult = await executeSSHCommand(vm, `cd ~/${projectPath} && docker-compose up -d`);
    if (deployResult.code !== 0) {
      // Try with docker compose plugin
      deployResult = await executeSSHCommand(vm, `cd ~/${projectPath} && docker compose up -d`);
    }
    if (deployResult.code !== 0) {
      return { success: false, message: `Failed to deploy: ${deployResult.stderr}` };
    }
    // Sync containers in DB
    await project.reload({ include: [{ model: VirtualMachine, as: 'virtualMachine' }] });
    await syncContainers(project);
    return { success: true, message: 'App deployed successfully', output: deployResult.stdout };
  } catch (error) {
    console.error('Error in deployBitnamiComposeOnVM:', error);
    return { success: false, message: error.message };
  }
};

// Deploy a project
export const deployProject = async (project, vm = null, additionalFiles = []) => {
  try {
    // If vm is not provided, get it from the project
    if (!vm) {
      vm = project.virtualMachine;
    }
    
    // Ensure Docker and Docker Compose are installed
    const dockerInstallResult = await ensureDockerInstalled(vm);
    if (!dockerInstallResult.success) {
      return dockerInstallResult;
    }
    
    // Check and fix Docker permissions if needed
    const fixPermissionsCmd = 'sudo usermod -aG docker $USER || true';
    await executeSSHCommand(vm, fixPermissionsCmd);
    
    // Ensure the base docker-hub-projects directory exists
    await executeSSHCommand(vm, 'mkdir -p ~/docker-hub-projects');
    
    // Update project path to be under ~/docker-hub-projects if it's not already
    let projectPath = project.path;
    if (!projectPath.startsWith('docker-hub-projects/')) {
      projectPath = `docker-hub-projects/${projectPath.replace(/^\/+|\/+$/g, '')}`;
      await project.update({ path: projectPath });
    }
    
    // Check if project directory exists
    const checkDirCmd = `if [ -d ~/"${projectPath}" ]; then echo "exists"; else echo "not_exists"; fi`;
    const dirCheck = await executeSSHCommand(vm, checkDirCmd);
    
    if (dirCheck.stdout.trim() === 'not_exists') {
      // Create the directory under home
      await executeSSHCommand(vm, `mkdir -p ~/"${projectPath}"`);
    }
    
    // If project has a compose file, write it to the VM in the project directory
    if (project.composeFile) {
      const writeComposeCmd = `cat > ~/"${projectPath}"/docker-compose.yml << 'EOL'
${project.composeFile}
EOL`;
      await executeSSHCommand(vm, writeComposeCmd);
    }
    
    // Write any additional files
    for (const file of additionalFiles) {
      if (file.content && file.path) {
        const writeFileCmd = `cat > ~/"${projectPath}"/${file.path} << 'EOL'
${file.content}
EOL`;
        await executeSSHCommand(vm, writeFileCmd);
      }
    }
    
    // Deploy the project using Docker Compose with multiple fallback methods
    // Try different Docker Compose command variations to ensure compatibility
    let deployResult;
    let deployed = false;
    
    // Method 1: Try with docker-compose command
    const deployCmd1 = `cd ~/"${projectPath}" && docker-compose up -d`;
    console.log(`Attempting to deploy with docker-compose command: ${deployCmd1}`);
    deployResult = await executeSSHCommand(vm, deployCmd1);
    
    if (deployResult.code === 0) {
      deployed = true;
      console.log(`Successfully deployed project using docker-compose command`);
    } else {
      console.log(`docker-compose command failed, trying docker compose plugin...`);
      
      // Method 2: Try with docker compose plugin command
      const deployCmd2 = `cd ~/"${projectPath}" && docker compose up -d`;
      console.log(`Attempting to deploy with docker compose plugin: ${deployCmd2}`);
      deployResult = await executeSSHCommand(vm, deployCmd2);
      
      if (deployResult.code === 0) {
        deployed = true;
        console.log(`Successfully deployed project using docker compose plugin`);
      }
    }
    
    if (!deployed) {
      return {
        success: false,
        message: `Failed to deploy project: ${deployResult.stderr}`
      };
    }
    
    // Get the containers created by the deployment
    await syncContainers(project);
    
    return {
      success: true,
      message: 'Project deployed successfully',
      output: deployResult.stdout
    };
  } catch (error) {
    console.error('Error deploying project:', error);
    return {
      success: false,
      message: `Error deploying project: ${error.message}`
    };
  }
};

// Stop a project
export const stopProject = async (project) => {
  try {
    const vm = project.virtualMachine;
    
    // Ensure project path is under docker-hub-projects
    let projectPath = project.path;
    if (!projectPath.startsWith('docker-hub-projects/')) {
      projectPath = `docker-hub-projects/${projectPath.replace(/^\/+|\/+$/g, '')}`;
      await project.update({ path: projectPath });
    }
    
    // Check if project directory exists
    const checkDirCmd = `if [ -d ~/"${projectPath}" ]; then echo "exists"; else echo "not_exists"; fi`;
    const dirCheck = await executeSSHCommand(vm, checkDirCmd);
    
    if (dirCheck.stdout.trim() === 'not_exists') {
      return {
        success: false,
        message: `Project directory ~/${projectPath} does not exist`
      };
    }
    
    // Stop the project using Docker Compose with multiple fallback methods
    let stopResult;
    let stopped = false;
    
    // Method 1: Try with docker-compose command
    const stopCmd1 = `cd ~/"${projectPath}" && docker-compose down`;
    console.log(`Attempting to stop with docker-compose command: ${stopCmd1}`);
    stopResult = await executeSSHCommand(vm, stopCmd1);
    
    if (stopResult.code === 0) {
      stopped = true;
      console.log(`Successfully stopped project using docker-compose command`);
    } else {
      console.log(`docker-compose command failed, trying docker compose plugin...`);
      
      // Method 2: Try with docker compose plugin command
      const stopCmd2 = `cd ~/"${projectPath}" && docker compose down`;
      console.log(`Attempting to stop with docker compose plugin: ${stopCmd2}`);
      stopResult = await executeSSHCommand(vm, stopCmd2);
      
      if (stopResult.code === 0) {
        stopped = true;
        console.log(`Successfully stopped project using docker compose plugin`);
      }
    }
    
    if (!stopped) {
      return {
        success: false,
        message: `Failed to stop project: ${stopResult.stderr}`
      };
    }
    
    return {
      success: true,
      message: 'Project stopped successfully',
      output: stopResult.stdout
    };
  } catch (error) {
    console.error('Error stopping project:', error);
    return {
      success: false,
      message: `Error stopping project: ${error.message}`
    };
  }
};

// Start a container
export const startContainer = async (container) => {
  try {
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Start the container
    const startCmd = `docker start ${container.dockerId}`;
    const startResult = await executeSSHCommand(vm, startCmd);
    
    if (startResult.code !== 0) {
      return {
        success: false,
        message: `Start failed: ${startResult.stderr}`
      };
    }
    
    // Update container status
    await container.update({ status: 'running' });
    
    return {
      success: true,
      message: 'Container started successfully'
    };
  } catch (error) {
    console.error('Error starting container:', error);
    return {
      success: false,
      message: `Start error: ${error.message}`
    };
  }
};

// Stop a container
export const stopContainer = async (container) => {
  try {
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Stop the container
    const stopCmd = `docker stop ${container.dockerId}`;
    const stopResult = await executeSSHCommand(vm, stopCmd);
    
    if (stopResult.code !== 0) {
      return {
        success: false,
        message: `Stop failed: ${stopResult.stderr}`
      };
    }
    
    // Update container status
    await container.update({ status: 'stopped' });
    
    return {
      success: true,
      message: 'Container stopped successfully'
    };
  } catch (error) {
    console.error('Error stopping container:', error);
    return {
      success: false,
      message: `Stop error: ${error.message}`
    };
  }
};

// Sync containers for a project
export const syncContainers = async (project) => {
  try {
    const vm = project.virtualMachine;
    
    // Get all containers for the project
    const listCmd = `cd ${project.path} && docker-compose ps -q | xargs docker inspect --format '{{json .}}'`;
    const listResult = await executeSSHCommand(vm, listCmd);
    
    if (listResult.code !== 0 || !listResult.stdout.trim()) {
      // No containers found or error
      return {
        success: true,
        message: 'No containers found for project',
        containers: []
      };
    }
    
    // Parse container data
    let containerData = [];
    try {
      // Split by newline and parse each line as JSON
      containerData = listResult.stdout.split('\n')
        .filter(line => line.trim())
        .map(line => JSON.parse(line));
    } catch (parseError) {
      console.error('Error parsing container data:', parseError);
      return {
        success: false,
        message: `Error parsing container data: ${parseError.message}`
      };
    }
    
    // Process each container
    const containers = [];
    for (const containerInfo of containerData) {
      // Get container name without leading slash
      const name = containerInfo.Name.replace(/^\//, '');
      const dockerId = containerInfo.Id;
      
      // Find or create container in database
      let container = await Container.findOne({
        where: { dockerId, vmId: vm.id }
      });
      
      if (!container) {
        container = await Container.findOne({
          where: { name, vmId: vm.id }
        });
      }
      
      if (!container) {
        // Create new container
        container = await Container.create({
          name,
          dockerId,
          vmId: vm.id,
          projectId: project.id,
          status: containerInfo.State.Status,
          image: containerInfo.Config.Image,
          created: new Date(containerInfo.Created)
        });
      } else {
        // Update existing container
        await container.update({
          dockerId,
          projectId: project.id,
          status: containerInfo.State.Status,
          image: containerInfo.Config.Image
        });
      }
      
      containers.push(container);
    }
    
    return {
      success: true,
      message: `Synced ${containers.length} containers for project`,
      containers
    };
  } catch (error) {
    console.error('Error syncing containers:', error);
    return {
      success: false,
      message: `Error syncing containers: ${error.message}`
    };
  }
};

// Helper function to parse container status
const parseContainerStatus = (status) => {
  switch (status.toLowerCase()) {
    case 'created':
      return 'created';
    case 'running':
      return 'running';
    case 'paused':
      return 'paused';
    case 'restarting':
      return 'restarting';
    case 'removing':
      return 'removing';
    case 'exited':
    case 'dead':
      return 'stopped';
    default:
      return 'unknown';
  }
};

// Ensure Docker and Docker Compose are installed on the VM
export const ensureDockerInstalled = async (vm) => {
  try {
    // Check if Docker is installed
    const checkDockerCmd = 'which docker';
    const checkDockerResult = await executeSSHCommand(vm, checkDockerCmd);
    
    let needsDockerInstall = checkDockerResult.code !== 0;
    
    // Check if Docker Compose is installed (check both docker-compose and docker compose)
    const checkComposeCmd = 'which docker-compose || docker compose version 2>/dev/null';
    const checkComposeResult = await executeSSHCommand(vm, checkComposeCmd);
    
    let needsComposeInstall = checkComposeResult.code !== 0;
    
    // If both are installed, we're good to go
    if (!needsDockerInstall && !needsComposeInstall) {
      console.log(`Docker and Docker Compose are already installed on VM ${vm.name}`);
      return { success: true };
    }
    
    // Install Docker if needed
    if (needsDockerInstall) {
      console.log(`Docker not found on VM ${vm.name}, attempting to install...`);
      const installDockerCmd = 'sudo apt-get update && sudo apt-get install -y docker.io && sudo systemctl enable docker && sudo systemctl start docker';
      const installDockerResult = await executeSSHCommand(vm, installDockerCmd);
      
      if (installDockerResult.code !== 0) {
        console.error(`Failed to install Docker on VM ${vm.name}:`, installDockerResult.stderr);
        return {
          success: false,
          message: `Failed to install Docker: ${installDockerResult.stderr}`
        };
      }
      console.log(`Successfully installed Docker on VM ${vm.name}`);
    }
    
    // Install Docker Compose if needed
    if (needsComposeInstall) {
      console.log(`Docker Compose not found on VM ${vm.name}, attempting to install...`);
      
      // Try multiple methods to install Docker Compose
      // Method 1: Use apt-get (for Ubuntu/Debian)
      let installComposeCmd = 'sudo apt-get update && sudo apt-get install -y docker-compose-plugin docker-compose';
      let installComposeResult = await executeSSHCommand(vm, installComposeCmd);
      
      // If apt-get fails, try the official installation method
      if (installComposeResult.code !== 0) {
        console.log(`apt-get install failed for Docker Compose, trying alternative method...`);
        
        // Method 2: Use the official installation method
        installComposeCmd = `
          sudo curl -L "https://github.com/docker/compose/releases/download/v2.24.6/docker-compose-\$(uname -s)-\$(uname -m)" -o /usr/local/bin/docker-compose && 
          sudo chmod +x /usr/local/bin/docker-compose
        `;
        installComposeResult = await executeSSHCommand(vm, installComposeCmd);
        
        // If that fails too, try installing the plugin version
        if (installComposeResult.code !== 0) {
          console.log(`Official installation failed for Docker Compose, trying plugin method...`);
          
          // Method 3: Install the plugin version
          installComposeCmd = `
            sudo mkdir -p /usr/local/lib/docker/cli-plugins && 
            sudo curl -L https://github.com/docker/compose/releases/download/v2.24.6/docker-compose-\$(uname -s)-\$(uname -m) -o /usr/local/lib/docker/cli-plugins/docker-compose && 
            sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
          `;
          installComposeResult = await executeSSHCommand(vm, installComposeCmd);
        }
      }
      
      // Check if any of the installation methods succeeded
      if (installComposeResult.code !== 0) {
        console.error(`Failed to install Docker Compose on VM ${vm.name}:`, installComposeResult.stderr);
        return {
          success: false,
          message: `Failed to install Docker Compose: ${installComposeResult.stderr}`
        };
      }
      console.log(`Successfully installed Docker Compose on VM ${vm.name}`);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error ensuring Docker and Docker Compose are installed:', error);
    return {
      success: false,
      message: `Error ensuring Docker and Docker Compose are installed: ${error.message}`
    };
  }
};

// Execute a command on a container
export const executeCommand = async (container, command, isShellCommand = false) => {
  try {
    console.log(`Executing command '${command}' on container ${container.name} (${container.id})`);
    
    // Check if container has a project association
    if (!container.dockerProject && container.projectId) {
      // Try to find the project
      const { DockerProject } = await import('../models/index.js');
      const project = await DockerProject.findByPk(container.projectId, {
        include: [{ model: VirtualMachine, as: 'virtualMachine' }]
      });
      
      if (project) {
        container.dockerProject = project;
      } else {
        console.error(`No project found for container ${container.name}`);
        return {
          success: false,
          stdout: '',
          stderr: `Error: Container ${container.name} has no associated project.`,
          code: 1
        };
      }
    }
    
    if (!container.dockerProject || !container.dockerProject.virtualMachine) {
      console.error(`Missing project or VM for container ${container.name}`);
      return {
        success: false,
        stdout: '',
        stderr: `Error: Container ${container.name} has no associated VM.`,
        code: 1
      };
    }
    
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Ensure we have a dockerId
    if (!container.dockerId) {
      console.error(`Container ${container.name} has no Docker ID`);
      
      // Try to find the container by name
      const findCmd = `docker ps -a --filter "name=${container.name}" --format "{{.ID}}"`;
      const findResult = await executeSSHCommand(vm, findCmd);
      
      if (findResult.code === 0 && findResult.stdout.trim()) {
        // Update the container with the found Docker ID
        const dockerId = findResult.stdout.trim();
        console.log(`Found Docker ID ${dockerId} for container ${container.name}`);
        await container.update({ dockerId });
        container.dockerId = dockerId;
      } else {
        return {
          success: false,
          stdout: '',
          stderr: `Error: Container ${container.name} not found on the VM.`,
          code: 1
        };
      }
    }
    
    // Check if container is running
    const statusCmd = `docker inspect --format='{{.State.Running}}' ${container.dockerId} 2>/dev/null || echo "false"`;
    const statusResult = await executeSSHCommand(vm, statusCmd);
    
    if (statusResult.stdout.trim() !== 'true') {
      return {
        success: false,
        stdout: '',
        stderr: `Container ${container.name} is not running. Please start it first.`,
        code: 1
      };
    }
    
    // Special handling for cd command since it affects the shell's state
    if (command.trim().startsWith('cd ')) {
      return {
        success: true,
        stdout: '',
        stderr: '',
        code: 0
      };
    }
    
    // COMPLETELY NEW APPROACH: Use a different method to execute commands
    // For shell commands, we'll use a completely different approach
    if (isShellCommand) {
      // Approach 1: Try using 'env' to execute the command
      const envCmd = `docker exec ${container.dockerId} env ${command} 2>&1`;
      console.log(`Executing with env: ${envCmd}`);
      const envResult = await executeSSHCommand(vm, envCmd);
      
      if (envResult.code === 0 || !envResult.stderr.includes('not a function')) {
        return {
          success: envResult.code === 0,
          stdout: envResult.stdout,
          stderr: envResult.stderr || '',
          code: envResult.code
        };
      }
      
      // Approach 2: Try using 'exec' to execute the command
      const execWrapperCmd = `docker exec ${container.dockerId} exec ${command} 2>&1`;
      console.log(`Executing with exec wrapper: ${execWrapperCmd}`);
      const execWrapperResult = await executeSSHCommand(vm, execWrapperCmd);
      
      if (execWrapperResult.code === 0 || !execWrapperResult.stderr.includes('not a function')) {
        return {
          success: execWrapperResult.code === 0,
          stdout: execWrapperResult.stdout,
          stderr: execWrapperResult.stderr || '',
          code: execWrapperResult.code
        };
      }
      
      // Approach 3: Try using 'eval' to execute the command
      const evalCmd = `docker exec ${container.dockerId} eval "${command.replace(/"/g, '\"')}" 2>&1`;
      console.log(`Executing with eval: ${evalCmd}`);
      const evalResult = await executeSSHCommand(vm, evalCmd);
      
      if (evalResult.code === 0 || !evalResult.stderr.includes('not a function')) {
        return {
          success: evalResult.code === 0,
          stdout: evalResult.stdout,
          stderr: evalResult.stderr || '',
          code: evalResult.code
        };
      }
      
      // Approach 4: Try with a simple wrapper that just runs the command directly
      // This avoids any shell interpretation issues
      const directCmd = `docker exec ${container.dockerId} ${command.split(' ')[0]} ${command.split(' ').slice(1).join(' ')} 2>&1`;
      console.log(`Executing direct command: ${directCmd}`);
      const directResult = await executeSSHCommand(vm, directCmd);
      
      if (directResult.code === 0 || !directResult.stderr.includes('not a function')) {
        return {
          success: directResult.code === 0,
          stdout: directResult.stdout,
          stderr: directResult.stderr || '',
          code: directResult.code
        };
      }
      
      // Approach 5: Last resort - try with a special command that just runs the command
      // This is a desperate attempt to run the command if all else fails
      const specialCmd = `docker exec ${container.dockerId} /bin/sh -c "set -e; ${command.replace(/"/g, '\"')}" 2>&1`;
      console.log(`Executing with special command: ${specialCmd}`);
      const specialResult = await executeSSHCommand(vm, specialCmd);
      
      return {
        success: specialResult.code === 0,
        stdout: specialResult.stdout,
        stderr: specialResult.stderr || '',
        code: specialResult.code
      };
    }
    
    // For non-shell commands, try direct execution
    const execCmd = `docker exec ${container.dockerId} ${command} 2>&1`;
    console.log(`Executing command: ${execCmd}`);
    const execResult = await executeSSHCommand(vm, execCmd);
    
    return {
      success: execResult.code === 0,
      stdout: execResult.stdout,
      stderr: execResult.stderr || '',
      code: execResult.code
    };
  } catch (error) {
    console.error('Error executing command on container:', error);
    return {
      success: false,
      stdout: '',
      stderr: `Command execution error: ${error.message}`,
      code: 1
    };
  }
};

// Restart a container
export const restartContainer = async (container) => {
  try {
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Restart the container
    const restartCmd = `docker restart ${container.dockerId}`;
    const restartResult = await executeSSHCommand(vm, restartCmd);
    
    if (restartResult.code !== 0) {
      return {
        success: false,
        message: `Restart failed: ${restartResult.stderr}`
      };
    }
    
    // Update container status
    await container.update({ status: 'running' });
    
    return {
      success: true,
      message: 'Container restarted successfully'
    };
  } catch (error) {
    console.error('Error restarting container:', error);
    return {
      success: false,
      message: `Restart error: ${error.message}`
    };
  }
};

// Get container status
export const getContainerStatus = async (container) => {
  try {
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Get container status
    const statusCmd = `docker inspect --format='{{.State.Status}} {{.State.Running}} {{.State.Restarting}} {{.State.ExitCode}}' ${container.dockerId}`;
    const statusResult = await executeSSHCommand(vm, statusCmd);
    
    if (statusResult.code !== 0) {
      return {
        success: false,
        message: `Failed to get status: ${statusResult.stderr}`
      };
    }
    
    // Parse status
    const [status, running, restarting, exitCode] = statusResult.stdout.trim().split(' ');
    let containerStatus = 'unknown';
    
    if (status) {
      containerStatus = parseContainerStatus(status);
    } else if (running === 'true') {
      containerStatus = 'running';
    } else if (restarting === 'true') {
      containerStatus = 'restarting';
    } else {
      containerStatus = 'stopped';
    }
    
    return {
      success: true,
      status: containerStatus,
      running: running === 'true',
      restarting: restarting === 'true',
      exitCode: parseInt(exitCode || '0')
    };
  } catch (error) {
    console.error('Error getting container status:', error);
    return {
      success: false,
      message: `Error getting status: ${error.message}`
    };
  }
};

// Get logs from a container
export const getContainerLogs = async (container, lines = 100) => {
  try {
    console.log(`Getting logs for container ${container.name} (${container.id})`);
    
    // Check if container has a project association
    if (!container.dockerProject && container.projectId) {
      // Try to find the project
      const { DockerProject } = await import('../models/index.js');
      const project = await DockerProject.findByPk(container.projectId, {
        include: [{ model: VirtualMachine, as: 'virtualMachine' }]
      });
      
      if (project) {
        container.dockerProject = project;
      } else {
        console.error(`No project found for container ${container.name}`);
        return {
          success: false,
          logs: `Error: Container ${container.name} has no associated project.`
        };
      }
    }
    
    if (!container.dockerProject || !container.dockerProject.virtualMachine) {
      console.error(`Missing project or VM for container ${container.name}`);
      return {
        success: false,
        logs: `Error: Container ${container.name} has no associated VM.`
      };
    }
    
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Ensure we have a dockerId
    if (!container.dockerId) {
      console.error(`Container ${container.name} has no Docker ID`);
      
      // Try to find the container by name
      const findCmd = `docker ps -a --filter "name=${container.name}" --format "{{.ID}}"`;  
      const findResult = await executeSSHCommand(vm, findCmd);
      
      if (findResult.code === 0 && findResult.stdout.trim()) {
        // Update the container with the found Docker ID
        const dockerId = findResult.stdout.trim();
        console.log(`Found Docker ID ${dockerId} for container ${container.name}`);
        await container.update({ dockerId });
        container.dockerId = dockerId;
      } else {
        return {
          success: false,
          logs: `Error: Container ${container.name} not found on the VM.`
        };
      }
    }
    
    // Get logs
    const logsCmd = `docker logs --tail=${lines} ${container.dockerId} 2>&1`;
    const logsResult = await executeSSHCommand(vm, logsCmd);
    
    if (logsResult.code !== 0) {
      return {
        success: false,
        logs: `Failed to get logs: ${logsResult.stderr}`
      };
    }
    
    return {
      success: true,
      logs: logsResult.stdout
    };
  } catch (error) {
    console.error('Error getting container logs:', error);
    return {
      success: false,
      logs: `Error getting logs: ${error.message}`
    };
  }
};

// Create an interactive shell session in a container
export const createShellSession = async (container) => {
  try {
    console.log(`Creating shell session for container ${container.name} (${container.id})`);
    
    // Check if container has a project association
    if (!container.dockerProject && container.projectId) {
      // Try to find the project
      const { DockerProject } = await import('../models/index.js');
      const project = await DockerProject.findByPk(container.projectId, {
        include: [{ model: VirtualMachine, as: 'virtualMachine' }]
      });
      
      if (project) {
        container.dockerProject = project;
      } else {
        console.error(`No project found for container ${container.name}`);
        return {
          success: false,
          stdout: '',
          stderr: `Error: Container ${container.name} has no associated project.`,
          code: 1
        };
      }
    }
    
    if (!container.dockerProject || !container.dockerProject.virtualMachine) {
      console.error(`Missing project or VM for container ${container.name}`);
      return {
        success: false,
        stdout: '',
        stderr: `Error: Container ${container.name} has no associated VM.`,
        code: 1
      };
    }
    
    const project = container.dockerProject;
    const vm = project.virtualMachine;
    
    // Ensure we have a dockerId
    if (!container.dockerId) {
      console.error(`Container ${container.name} has no Docker ID`);
      
      // Try to find the container by name
      const findCmd = `docker ps -a --filter "name=${container.name}" --format "{{.ID}}"`;
      const findResult = await executeSSHCommand(vm, findCmd);
      
      if (findResult.code === 0 && findResult.stdout.trim()) {
        // Update the container with the found Docker ID
        const dockerId = findResult.stdout.trim();
        console.log(`Found Docker ID ${dockerId} for container ${container.name}`);
        await container.update({ dockerId });
        container.dockerId = dockerId;
      } else {
        return {
          success: false,
          stdout: '',
          stderr: `Error: Container ${container.name} not found on the VM.`,
          code: 1
        };
      }
    }
    
    // Check if container is running
    const statusCmd = `docker inspect --format='{{.State.Running}}' ${container.dockerId} 2>/dev/null || echo "false"`;
    const statusResult = await executeSSHCommand(vm, statusCmd);
    
    if (statusResult.stdout.trim() !== 'true') {
      return {
        success: false,
        stdout: '',
        stderr: `Container ${container.name} is not running. Please start it first.`,
        code: 1
      };
    }
    
    // Create a shell session in the container
    // Use a simple command to test if we can access the shell without -it flags
    const shellTestCmd = `docker exec ${container.dockerId} /bin/sh -c "echo Shell access successful" 2>&1 || docker exec ${container.dockerId} /bin/bash -c "echo Shell access successful" 2>&1`;
    console.log(`Testing shell access: ${shellTestCmd}`);
    const shellTestResult = await executeSSHCommand(vm, shellTestCmd);
    
    // Check if we have shell access
    if (shellTestResult.stdout.includes("Shell access successful")) {
      // Determine which shell is available
      const shellType = shellTestResult.stdout.includes("/bin/sh") ? "sh" : "bash";
      console.log(`Shell access successful using ${shellType}`);
      
      return {
        success: true,
        stdout: `Shell access for container: ${container.name} (${container.dockerId})\nVM: ${vm.name}\nType 'exit' or 'quit' to close shell.`,
        shellType: shellType,
        containerName: container.name,
        dockerId: container.dockerId,
        vmId: vm.id,
        vmName: vm.name,
        code: 0
      };
    }
    
    // Try a different approach - check if specific shells exist
    const checkShellsCmd = `docker exec ${container.dockerId} ls -la /bin/bash 2>/dev/null || docker exec ${container.dockerId} ls -la /bin/sh 2>/dev/null || echo "No shell found"`;
    console.log(`Checking for available shells: ${checkShellsCmd}`);
    const checkShellsResult = await executeSSHCommand(vm, checkShellsCmd);
    
    if (!checkShellsResult.stdout.includes("No shell found")) {
      // Determine which shell is available
      const shellType = checkShellsResult.stdout.includes("/bin/bash") ? "bash" : "sh";
      console.log(`Found ${shellType} shell in container`);
      
      return {
        success: true,
        stdout: `Shell access for container: ${container.name} (${container.dockerId})\nVM: ${vm.name}\nType 'exit' or 'quit' to close shell.`,
        shellType: shellType,
        containerName: container.name,
        dockerId: container.dockerId,
        vmId: vm.id,
        vmName: vm.name,
        code: 0
      };
    }
    
    // If we got here, we couldn't find a shell
    console.error(`No shell found in container ${container.name}`);
    return {
      success: false,
      stdout: '',
      stderr: `Failed to create shell session. The container might not have a shell available.`,
      code: 1
    };
  } catch (error) {
    console.error('Error creating shell session:', error);
    return {
      success: false,
      stdout: '',
      stderr: `Shell session error: ${error.message}`,
      code: 1
    };
  }
};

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
      message: `Successfully scanned ${containerData.length} containers on VM ${vm.name}`,
      count: containerData.length
    };
  } catch (error) {
    console.error('Error scanning VM containers:', error);
    return {
      success: false,
      message: `Error scanning containers: ${error.message}`
    };
  }
};
