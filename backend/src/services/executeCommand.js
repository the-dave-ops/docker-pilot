// Execute a command on a container
export const executeCommand = async (container, command, isShellSession = false) => {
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
    
    // For shell commands, we need a different approach
    // First, check if this is a basic command that needs special handling
    const basicCommands = ['ls', 'pwd', 'cd', 'cat', 'grep', 'find', 'mkdir', 'rm', 'cp', 'mv'];
    const commandName = command.trim().split(' ')[0];
    
    if (basicCommands.includes(commandName)) {
      // For basic commands, use 'command' prefix to bypass shell functions
      const modifiedCmd = `docker exec ${container.dockerId} command ${command} 2>&1`;
      console.log(`Executing basic command with 'command' prefix: ${modifiedCmd}`);
      const cmdResult = await executeSSHCommand(vm, modifiedCmd);
      
      if (cmdResult.code === 0) {
        return {
          success: true,
          stdout: cmdResult.stdout,
          stderr: cmdResult.stderr || '',
          code: 0
        };
      }
    }
    
    // Try with sh -c
    const shCmd = `docker exec ${container.dockerId} sh -c "command ${command.replace(/"/g, '\"')}" 2>&1`;
    console.log(`Executing with sh and command prefix: ${shCmd}`);
    const shResult = await executeSSHCommand(vm, shCmd);
    
    if (shResult.code === 0 || !shResult.stderr.includes('not a function')) {
      return {
        success: shResult.code === 0,
        stdout: shResult.stdout,
        stderr: shResult.stderr || '',
        code: shResult.code
      };
    }
    
    // If sh failed, try with bash -c
    const bashCmd = `docker exec ${container.dockerId} bash -c "command ${command.replace(/"/g, '\"')}" 2>&1`;
    console.log(`Executing with bash and command prefix: ${bashCmd}`);
    const bashResult = await executeSSHCommand(vm, bashCmd);
    
    if (bashResult.code === 0 || !bashResult.stderr.includes('not a function')) {
      return {
        success: bashResult.code === 0,
        stdout: bashResult.stdout,
        stderr: bashResult.stderr || '',
        code: bashResult.code
      };
    }
    
    // If both shell approaches failed, try direct execution as a last resort
    const directCmd = `docker exec ${container.dockerId} ${command} 2>&1`;
    console.log(`Trying direct execution: ${directCmd}`);
    const directResult = await executeSSHCommand(vm, directCmd);
    
    return {
      success: directResult.code === 0,
      stdout: directResult.stdout,
      stderr: directResult.stderr || '',
      code: directResult.code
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

// Import the executeSSHCommand function
import { executeSSHCommand } from './sshService.js';
import { VirtualMachine } from '../models/index.js';
