// shell-fix.js - A utility to fix shell command execution in Docker containers

// Map of basic commands to their direct binary paths
const commandMap = {
  'ls': '/bin/ls',
  'pwd': '/bin/pwd',
  'cd': '/bin/cd',
  'cat': '/bin/cat',
  'grep': '/bin/grep',
  'find': '/usr/bin/find',
  'mkdir': '/bin/mkdir',
  'rm': '/bin/rm',
  'cp': '/bin/cp',
  'mv': '/bin/mv',
  'echo': '/bin/echo',
  'ps': '/bin/ps',
  'top': '/usr/bin/top',
  'df': '/bin/df',
  'du': '/usr/bin/du'
};

/**
 * Fix a shell command to work in minimal shell environments
 * @param {string} command - The original command
 * @returns {string} - The fixed command
 */
export function fixShellCommand(command) {
  if (!command || typeof command !== 'string') {
    return command;
  }

  // Extract the command name (first word)
  const parts = command.trim().split(/\s+/);
  const cmdName = parts[0];
  
  // If this is a known command, replace it with the full path
  if (commandMap[cmdName]) {
    parts[0] = commandMap[cmdName];
    return parts.join(' ');
  }
  
  // If it's not in our map, try prefixing with 'command'
  return `command ${command}`;
}

/**
 * Generate a shell command that will work in any container
 * @param {string} containerId - Docker container ID
 * @param {string} command - The command to execute
 * @returns {string} - Docker exec command that will work in any container
 */
export function generateContainerCommand(containerId, command) {
  const fixedCommand = fixShellCommand(command);
  
  // Try multiple approaches in a single command with fallbacks
  return `docker exec ${containerId} sh -c "${fixedCommand.replace(/"/g, '\\"')}" 2>&1 || ` +
         `docker exec ${containerId} bash -c "${fixedCommand.replace(/"/g, '\\"')}" 2>&1 || ` +
         `docker exec ${containerId} ${fixedCommand} 2>&1`;
}

export default {
  fixShellCommand,
  generateContainerCommand
};
