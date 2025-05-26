import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { 
  Terminal, 
  X, 
  Send, 
  Copy, 
  Trash2,
  Download, 
  Maximize2,
  Minimize2,
  Loader2
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

export default function ContainerShell({ 
  container, 
  project, 
  isOpen, 
  onClose, 
  apiExecuteCommand,
  canAccessShell 
}) {
  const [command, setCommand] = useState("");
  const [output, setOutput] = useState([]);
  const [isConnecting, setIsConnecting] = useState(false);
  const [currentPath, setCurrentPath] = useState('~');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const terminalRef = useRef(null);
  const inputRef = useRef(null);
  const outputEndRef = useRef(null);

  const [commandHistory, setCommandHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Initialize shell session when dialog opens
  useEffect(() => {
    if (isOpen && container) {
      setOutput([]);
      setIsConnecting(true);
      
      // Create a shell session
      const initShell = async () => {
        try {
          // Use the new createShellSession API
          const shellSession = await apiExecuteCommand.createShellSession(container.id);
          
          if (shellSession.success) {
            // Display the shell session welcome message
            setOutput([
              { type: 'system', content: shellSession.stdout, timestamp: new Date() },
              { type: 'prompt', content: `${shellSession.shellType === 'bash' ? 'bash' : 'sh'}@${container.name}:${currentPath}$`, timestamp: new Date() }
            ]);
          } else {
            // Display error message
            setOutput([
              { type: 'error', content: shellSession.stderr || 'Failed to create shell session', timestamp: new Date() }
            ]);
          }
        } catch (error) {
          console.error('Error creating shell session:', error);
          setOutput([
            { type: 'error', content: `Error creating shell session: ${error.message}`, timestamp: new Date() }
          ]);
        } finally {
          setIsConnecting(false);
          if (inputRef.current) inputRef.current.focus();
        }
      };
      
      initShell();
    }
  }, [isOpen, container]);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [output]);

  useEffect(() => {
    if (isOpen && !isConnecting && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isConnecting]);

  const [loading, setLoading] = useState(false);

  const scrollToBottom = () => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [output]);

  const handleCommandSubmit = async (e) => {
    e.preventDefault();
    if (!command.trim() || !container || !apiExecuteCommand) return;

    const submittedCmd = command.trim();
    setCommand("");

    // Add to history
    if (submittedCmd && submittedCmd !== commandHistory[commandHistory.length -1]) {
        setCommandHistory(prev => [...prev, submittedCmd]);
    }
    setHistoryIndex(-1);

    // Get the current prompt style
    const promptPrefix = output.length > 0 && output[output.length - 1].type === 'prompt' 
      ? output[output.length - 1].content.split('$')[0] 
      : `sh@${container.name}:${currentPath}`;

    // Display command in output
    setOutput(prev => [...prev, {
      type: 'command',
      content: `${promptPrefix}$ ${submittedCmd}`,
      timestamp: new Date()
    }]);
    
    if (submittedCmd.toLowerCase() === 'exit' || submittedCmd.toLowerCase() === 'quit') {
        onClose();
        return;
    }
    if (submittedCmd.toLowerCase() === 'clear') {
        setOutput([
            { type: 'system', content: `Shell cleared.`, timestamp: new Date()},
            { type: 'prompt', content: `${promptPrefix}$ `, timestamp: new Date()}
        ]);
        return;
    }

    try {
      setLoading(true);
      // For the 'c is not a function' error, we'll use a client-side workaround
      // Instead of trying to execute the command directly, we'll parse and handle it ourselves
      
      // First, determine what type of command we're dealing with
      const commandParts = submittedCmd.trim().split(/\s+/);
      const baseCommand = commandParts[0];
      const args = commandParts.slice(1);
      
      // Special handling for common commands that might trigger the error
      let result;
      
      // For 'ls' command, we'll use a special approach
      if (baseCommand === 'ls') {
        // First try with the direct command
        result = await apiExecuteCommand(container.id, submittedCmd, true);
        
        // If we get the error, try with the full path
        if (result.stderr && result.stderr.includes('not a function')) {
          const lsCommand = `/bin/ls ${args.join(' ')}`;
          console.log('Trying ls with full path:', lsCommand);
          result = await apiExecuteCommand(container.id, lsCommand, true);
        }
      }
      // For 'cat' command
      else if (baseCommand === 'cat') {
        // First try with the direct command
        result = await apiExecuteCommand(container.id, submittedCmd, true);
        
        // If we get the error, try with the full path
        if (result.stderr && result.stderr.includes('not a function')) {
          const catCommand = `/bin/cat ${args.join(' ')}`;
          console.log('Trying cat with full path:', catCommand);
          result = await apiExecuteCommand(container.id, catCommand, true);
        }
      }
      // For commands with pipes or redirections
      else if (submittedCmd.includes('|') || submittedCmd.includes('>') || submittedCmd.includes('<')) {
        // Use a shell wrapper to handle pipes and redirections
        const shellCommand = `sh -c "${submittedCmd.replace(/"/g, '\"')}"`;  
        console.log('Using shell wrapper for command with pipes/redirections:', shellCommand);
        result = await apiExecuteCommand(container.id, shellCommand, true);
        
        // If that fails, try with bash
        if (result.stderr && result.stderr.includes('not a function')) {
          const bashCommand = `bash -c "${submittedCmd.replace(/"/g, '\"')}"`;  
          console.log('Trying bash wrapper:', bashCommand);
          result = await apiExecuteCommand(container.id, bashCommand, true);
        }
      }
      // For all other commands
      else {
        // Try with a simple direct execution first
        result = await apiExecuteCommand(container.id, submittedCmd, true);
        
        // If we get the error, try with a shell wrapper
        if (result.stderr && result.stderr.includes('not a function')) {
          // Try with a shell wrapper
          const shellCommand = `sh -c "${submittedCmd.replace(/"/g, '\"')}"`;  
          console.log('Trying with shell wrapper:', shellCommand);
          result = await apiExecuteCommand(container.id, shellCommand, true);
          
          // If that fails too, try with bash
          if (result.stderr && result.stderr.includes('not a function')) {
            const bashCommand = `bash -c "${submittedCmd.replace(/"/g, '\"')}"`;  
            console.log('Trying with bash wrapper:', bashCommand);
            result = await apiExecuteCommand(container.id, bashCommand, true);
          }
        }
      }
      
      // If we still have the error, provide a helpful message to the user
      if (result && result.stderr && result.stderr.includes('not a function')) {
        // Create a custom result with a more helpful error message
        result = {
          success: false,
          stdout: '',
          stderr: `Command '${baseCommand}' failed with 'not a function' error. This container might not have the command available or it might be using a minimal shell environment.`,
          code: 1
        };
      }
      
      // Process the command output
      let cmdOutput = "";
      if (result.stdout) cmdOutput += result.stdout;
      if (result.stderr) cmdOutput += (cmdOutput ? '\n' : '') + result.stderr;
      
      // Only show error code if non-zero and no stderr
      if (result.code !== 0 && !result.stderr) {
        cmdOutput += (cmdOutput ? '\n' : '') + `Exited with code ${result.code}`;
      }

      // If the command was 'pwd', update the current path
      if (submittedCmd.toLowerCase() === 'pwd' && result.stdout) {
        setCurrentPath(result.stdout.trim());
      }

      // Display the command output
      if (cmdOutput) {
        setOutput(prev => [...prev, {
          type: 'output',
          content: cmdOutput,
          timestamp: new Date()
        }]);
      }

      // Basic PWD update if 'cd' command
      if (submittedCmd.startsWith('cd ')) {
        const parts = submittedCmd.split(/\s+/);
        if (parts.length > 1) {
          let newPath = parts[1];
          if (newPath === '..') {
            const pathParts = currentPath.split('/').filter(p => p);
            pathParts.pop();
            newPath = '/' + pathParts.join('/');
          } else if (!newPath.startsWith('/')) {
            newPath = (currentPath === '/' ? '' : currentPath) + '/' + newPath;
          }
          newPath = newPath.replace(/\/+/g, '/');
          if (newPath !== '/' && newPath.endsWith('/')) newPath = newPath.slice(0, -1);
          if (!newPath) newPath = '/';
          setCurrentPath(newPath);
        }
      }
      
    } catch (error) {
      setOutput(prev => [...prev, {
        type: 'error',
        content: `Error executing command: ${error.message}`,
        timestamp: new Date()
      }]);
    } finally {
       setLoading(false);
       // Add the prompt for the next command
       setOutput(prev => [...prev, {
        type: 'prompt',
        content: `${promptPrefix}$ `,
        timestamp: new Date()
      }]);
    }
  };
  
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (commandHistory.length > 0) {
            const newIndex = historyIndex <= 0 ? commandHistory.length -1 : historyIndex -1;
            setHistoryIndex(newIndex);
            setCommand(commandHistory[newIndex] || "");
        }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (commandHistory.length > 0) {
            if (historyIndex === -1 || historyIndex === commandHistory.length -1) {
                setHistoryIndex(-1);
                setCommand("");
            } else {
                const newIndex = historyIndex + 1;
                setHistoryIndex(newIndex);
                setCommand(commandHistory[newIndex] || "");
            }
        }
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-3xl h-[70vh] flex flex-col p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="flex items-center">
            <Terminal className="w-5 h-5 mr-2 text-blue-500" />
            Shell: {container?.name}
          </DialogTitle>
          <DialogDescription>
            Project: {project?.name || 'N/A'} | VM: {project?.vm_name || 'N/A'}
          </DialogDescription>
        </DialogHeader>
        
        {!canAccessShell ? (
            <div className="flex-grow flex flex-col items-center justify-center p-6 text-center">
                <ShieldAlert className="w-16 h-16 text-yellow-500 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Premium Feature</h3>
                <p className="text-gray-600 dark:text-gray-400">
                    Access to the container shell is a premium feature. Please upgrade your plan to use this functionality.
                </p>
                <Button onClick={onClose} className="mt-6">Close</Button>
            </div>
        ) : (
          <div className="flex-grow overflow-hidden flex flex-col p-4 space-y-2">
            <div 
              className="flex-grow bg-black text-white p-3 rounded-md font-mono text-sm overflow-y-auto"
              onClick={() => inputRef.current?.focus()}
            >
              {output.map((line, index) => {
                // Ensure line.content is always a string
                const content = typeof line === 'object' && line.content ? String(line.content) : String(line);
                return (
                  <div key={index} dangerouslySetInnerHTML={{ __html: content.replace(/ /g, '&nbsp;') }} />
                );
              })}
              <div ref={outputEndRef} />
            </div>
            <form onSubmit={handleCommandSubmit} className="flex gap-2">
              <span className="text-green-400 font-mono hidden sm:inline self-center">$&nbsp;</span>
              <Input
                ref={inputRef}
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter command..."
                className="flex-grow font-mono bg-gray-800 text-gray-200 border-gray-700 focus:ring-blue-500"
                disabled={loading}
                autoCapitalize="none"
                autoCorrect="off"
              />
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="animate-spin h-4 w-4" /> : "Send"}
              </Button>
            </form>
          </div>
        )}
         {!canAccessShell && (
             <DialogFooter className="p-4 border-t">
                <Button variant="outline" onClick={onClose}>Close</Button>
             </DialogFooter>
         )}
      </DialogContent>
    </Dialog>
  );
}