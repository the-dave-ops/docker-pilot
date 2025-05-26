import { executeSSHCommand } from './sshService.js';
import { VirtualMachine } from '../models/index.js';

// Execute a shell command in a container
export const executeShellCommand = async (container, command) => {
  try {
    console.log(`Executing shell command '${command}' on container ${container.name} (${container.id})`);
    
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
    
    // Try different shell approaches
    
    // 1. Try with sh -c
    const shCmd = `docker exec ${container.dockerId} sh -c "${command.replace(/"/g, '\\"')}" 2>&1`;
    console.log(`Executing with sh: ${shCmd}`);
    const shResult = await executeSSHCommand(vm, shCmd);
    
    // If sh command succeeded or didn't have the specific error, return its result
    if (shResult.code === 0 || !shResult.stderr.includes('not a function')) {
      return {
        success: shResult.code === 0,
        stdout: shResult.stdout,
        stderr: shResult.stderr || '',
        code: shResult.code
      };
    }
    
    // 2. Try with bash -c
    const bashCmd = `docker exec ${container.dockerId} bash -c "${command.replace(/"/g, '\\"')}" 2>&1`;
    console.log(`Executing with bash: ${bashCmd}`);
    const bashResult = await executeSSHCommand(vm, bashCmd);
    
    // If bash command succeeded or didn't have the specific error, return its result
    if (bashResult.code === 0 || !bashResult.stderr.includes('not a function')) {
      return {
        success: bashResult.code === 0,
        stdout: bashResult.stdout,
        stderr: bashResult.stderr || '',
        code: bashResult.code
      };
    }
    
    // 3. As a last resort, try direct execution
    const execCmd = `docker exec ${container.dockerId} ${command} 2>&1`;
    console.log(`Trying direct execution: ${execCmd}`);
    const execResult = await executeSSHCommand(vm, execCmd);
    
    return {
      success: execResult.code === 0,
      stdout: execResult.stdout,
      stderr: execResult.stderr || '',
      code: execResult.code
    };
  } catch (error) {
    console.error('Error executing shell command on container:', error);
    return {
      success: false,
      stdout: '',
      stderr: `Command execution error: ${error.message}`,
      code: 1
    };
  }
};

// Create a shell session in a container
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
