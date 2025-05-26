import { Client } from 'ssh2';
import fs from 'fs';

// Test SSH connection to a VM
export const testSSHConnection = async (vm) => {
  return new Promise((resolve) => {
    try {
      console.log(`Testing SSH connection to ${vm.host}:${vm.port} as ${vm.username}`);
      
      const conn = new Client();
      
      // Set timeout for connection
      const timeout = setTimeout(() => {
        conn.end();
        resolve({
          success: false,
          vm_status: 'offline',
          message: 'Connection timed out'
        });
      }, 15000); // Increased timeout for slower connections
      
      conn.on('ready', () => {
        console.log(`SSH connection established to ${vm.host}`);
        clearTimeout(timeout);
        conn.exec('echo "Connection successful"', (err, stream) => {
          if (err) {
            console.error(`Command execution error: ${err.message}`);
            conn.end();
            resolve({
              success: false,
              vm_status: 'error',
              message: `Command execution error: ${err.message}`
            });
            return;
          }
          
          let output = '';
          
          stream.on('data', (data) => {
            output += data.toString();
          });
          
          stream.on('close', (code) => {
            console.log(`Command completed with code ${code}, output: ${output.trim()}`);
            conn.end();
            resolve({
              success: code === 0,
              vm_status: code === 0 ? 'online' : 'error',
              message: output.trim() || (code === 0 ? 'Connection successful' : `Command exited with code ${code}`)
            });
          });
        });
      });
      
      conn.on('error', (err) => {
        console.error(`SSH connection error: ${err.message}`);
        clearTimeout(timeout);
        resolve({
          success: false,
          vm_status: 'offline',
          message: `Connection error: ${err.message}`
        });
      });
      
      // Connect to the VM
      const connectConfig = {
        host: vm.host,
        port: parseInt(vm.port, 10) || 22,
        username: vm.username,
        readyTimeout: 15000,
        // Add more options for better error handling
        tryKeyboard: false,
        keepaliveInterval: 5000
      };
      
      // Add authentication method
      if (vm.sshKey) {
        try {
          // Handle different formats of SSH keys
          const privateKey = vm.sshKey.trim();
          console.log(`Using SSH key authentication (${privateKey.length} characters)`);
          connectConfig.privateKey = privateKey;
        } catch (keyError) {
          console.error(`Error processing SSH key: ${keyError.message}`);
          resolve({
            success: false,
            vm_status: 'error',
            message: `SSH key error: ${keyError.message}`
          });
          return;
        }
      } else if (vm.password) {
        console.log('Using password authentication');
        connectConfig.password = vm.password;
      } else {
        console.error('No authentication method provided');
        resolve({
          success: false,
          vm_status: 'error',
          message: 'No authentication method provided'
        });
        return;
      }
      
      console.log(`Attempting to connect to ${vm.host}:${vm.port}...`);
      conn.connect(connectConfig);
    } catch (error) {
      console.error(`Unexpected error in testSSHConnection: ${error.message}`);
      resolve({
        success: false,
        vm_status: 'error',
        message: `Unexpected error: ${error.message}`
      });
    }
  });
};

// Execute a command on a VM via SSH
export const executeSSHCommand = async (vm, command) => {
  return new Promise((resolve, reject) => {
    try {
      console.log(`Executing SSH command on ${vm.host}: ${command}`);
      
      const conn = new Client();
      
      // Set timeout for connection
      const timeout = setTimeout(() => {
        conn.end();
        console.error(`SSH connection to ${vm.host} timed out after 30 seconds`);
        // Instead of rejecting, resolve with an error code
        resolve({
          stdout: '',
          stderr: 'Connection timed out after 30 seconds',
          code: 1
        });
      }, 30000); // Increased timeout to 30 seconds
      
      conn.on('ready', () => {
        console.log(`SSH connection established to ${vm.host}, executing command`);
        clearTimeout(timeout);
        
        // Set a command execution timeout
        const cmdTimeout = setTimeout(() => {
          console.error(`Command execution timed out after 60 seconds: ${command}`);
          conn.end();
          resolve({
            stdout: '',
            stderr: 'Command execution timed out after 60 seconds',
            code: 1
          });
        }, 60000); // 60 second timeout for command execution
        
        conn.exec(command, (err, stream) => {
          if (err) {
            console.error(`Command execution error: ${err.message}`);
            clearTimeout(cmdTimeout);
            conn.end();
            resolve({
              stdout: '',
              stderr: `Command execution error: ${err.message}`,
              code: 1
            });
            return;
          }
          
          let stdout = '';
          let stderr = '';
          
          stream.on('data', (data) => {
            stdout += data.toString();
          });
          
          stream.stderr.on('data', (data) => {
            stderr += data.toString();
          });
          
          stream.on('close', (code) => {
            clearTimeout(cmdTimeout);
            console.log(`Command completed with code ${code}`);
            if (stderr) {
              console.log(`Command stderr: ${stderr}`);
            }
            conn.end();
            resolve({
              stdout,
              stderr,
              code
            });
          });
        });
      });
      
      conn.on('error', (err) => {
        console.error(`SSH connection error to ${vm.host}: ${err.message}`);
        clearTimeout(timeout);
        // Instead of rejecting, resolve with an error code
        resolve({
          stdout: '',
          stderr: `SSH connection error: ${err.message}`,
          code: 1
        });
      });
      
      // Connect to the VM
      const connectConfig = {
        host: vm.host,
        port: parseInt(vm.port, 10) || 22,
        username: vm.username,
        readyTimeout: 15000,
        tryKeyboard: false,
        keepaliveInterval: 5000
      };
      
      // Add authentication method
      if (vm.sshKey) {
        try {
          const privateKey = vm.sshKey.trim();
          console.log(`Using SSH key authentication (${privateKey.length} characters)`);
          
          // Handle different key formats
          connectConfig.privateKey = privateKey;
          
          // Add additional options for better key handling
          connectConfig.algorithms = {
            serverHostKey: [
              'ssh-rsa',
              'ecdsa-sha2-nistp256',
              'ecdsa-sha2-nistp384',
              'ecdsa-sha2-nistp521',
              'ssh-ed25519'
            ]
          };
          
          // Ignore host key verification (development only)
          connectConfig.hostVerifier = () => true;
          
        } catch (keyError) {
          console.error(`Error processing SSH key: ${keyError.message}`);
          resolve({
            stdout: '',
            stderr: `SSH key error: ${keyError.message}`,
            code: 1
          });
          return;
        }
      } else if (vm.password) {
        console.log('Using password authentication');
        connectConfig.password = vm.password;
      } else {
        console.error('No authentication method provided');
        resolve({
          stdout: '',
          stderr: 'No authentication method provided',
          code: 1
        });
        return;
      }
      
      console.log(`Attempting to connect to ${vm.host}:${vm.port}...`);
      conn.connect(connectConfig);
    } catch (error) {
      console.error(`Unexpected error in executeSSHCommand: ${error.message}`);
      reject(new Error(`Unexpected error: ${error.message}`));
    }
  });
};

// Upload a file to a VM via SSH
export const uploadFileToVM = async (vm, localPath, remotePath) => {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    
    conn.on('ready', () => {
      conn.sftp((err, sftp) => {
        if (err) {
          conn.end();
          reject(new Error(`SFTP error: ${err.message}`));
          return;
        }
        
        const readStream = fs.createReadStream(localPath);
        const writeStream = sftp.createWriteStream(remotePath);
        
        writeStream.on('close', () => {
          conn.end();
          resolve({
            success: true,
            message: `File uploaded successfully to ${remotePath}`
          });
        });
        
        writeStream.on('error', (err) => {
          conn.end();
          reject(new Error(`File upload error: ${err.message}`));
        });
        
        readStream.pipe(writeStream);
      });
    });
    
    conn.on('error', (err) => {
      reject(new Error(`Connection error: ${err.message}`));
    });
    
    // Connect to the VM
    const connectConfig = {
      host: vm.host,
      port: vm.port,
      username: vm.username,
      readyTimeout: 10000
    };
    
    // Add authentication method
    if (vm.sshKey) {
      connectConfig.privateKey = vm.sshKey;
    } else if (vm.password) {
      connectConfig.password = vm.password;
    }
    
    conn.connect(connectConfig);
  });
};

// Download a file from a VM via SSH
export const downloadFileFromVM = async (vm, remotePath, localPath) => {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    
    conn.on('ready', () => {
      conn.sftp((err, sftp) => {
        if (err) {
          conn.end();
          reject(new Error(`SFTP error: ${err.message}`));
          return;
        }
        
        const readStream = sftp.createReadStream(remotePath);
        const writeStream = fs.createWriteStream(localPath);
        
        writeStream.on('close', () => {
          conn.end();
          resolve({
            success: true,
            message: `File downloaded successfully to ${localPath}`
          });
        });
        
        writeStream.on('error', (err) => {
          conn.end();
          reject(new Error(`File download error: ${err.message}`));
        });
        
        readStream.on('error', (err) => {
          conn.end();
          reject(new Error(`Remote file read error: ${err.message}`));
        });
        
        readStream.pipe(writeStream);
      });
    });
    
    conn.on('error', (err) => {
      reject(new Error(`Connection error: ${err.message}`));
    });
    
    // Connect to the VM
    const connectConfig = {
      host: vm.host,
      port: vm.port,
      username: vm.username,
      readyTimeout: 10000
    };
    
    // Add authentication method
    if (vm.sshKey) {
      connectConfig.privateKey = vm.sshKey;
    } else if (vm.password) {
      connectConfig.password = vm.password;
    }
    
    conn.connect(connectConfig);
  });
};
