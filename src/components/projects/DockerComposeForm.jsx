
import React, { useState, useEffect, useRef } from "react";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Layers, X, AlertCircle, AlertTriangle, Upload, File, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

export default function DockerComposeForm({ onClose, editProject = null, onSuccess, allVMs = [], preSelectedVmId = null }) {
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    name: "",
    vmId: "", // Changed to match backend field name
    path: "",
    // status: "stopped", // Status is managed by backend mostly
    composeFile: `version: '3.8'\nservices:\n  web:\n    image: nginx:latest\n    ports:\n      - "80:80"` // Changed to match backend field name
  });
  
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (editProject) {
      setFormData({
        name: editProject.name || "",
        vmId: editProject.vmId || editProject.virtual_machine_id || "", // Handle both field names for backward compatibility
        path: editProject.path || "",
        composeFile: editProject.composeFile || editProject.docker_compose_file || formData.composeFile,
        // status: editProject.status || "stopped", // Don't set status from edit form directly
      });
    } else {
      // For new project
      setFormData(prev => ({
        ...prev, // keep default compose file
        name: "",
        vmId: preSelectedVmId || (allVMs.length > 0 ? allVMs[0].id.toString() : ""),
        path: "",
      }));
    }
  }, [editProject, preSelectedVmId, allVMs]);


  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError("");
  };

  // Handle file selection
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Add new files to the uploadedFiles state
    setUploadedFiles(prev => {
      // Create a new array with existing files
      const newFiles = [...prev];
      
      // Add new files, preserving directory structure
      files.forEach(file => {
        // Get the relative path from the webkitRelativePath property
        const relativePath = file.webkitRelativePath || file.name;
        const fileName = relativePath.includes('/') ? relativePath : file.name;
        
        // Check for duplicates by full path
        const isDuplicate = newFiles.some(existingFile => 
          existingFile.fullPath === fileName || existingFile.name === fileName
        );
        
        if (!isDuplicate) {
          // Store the file with its path information
          newFiles.push({
            ...file,
            fullPath: fileName,
            isFromDirectory: relativePath.includes('/')
          });
        }
      });
      
      return newFiles;
    });
    
    // Reset the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Remove a file from the list
  const removeFile = (fileName) => {
    setUploadedFiles(prev => prev.filter(file => 
      file.fullPath !== fileName && file.name !== fileName
    ));
  };
  
  // Convert files to base64 for sending to the server
  const filesToBase64 = async (files) => {
    const filePromises = files.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
          // Extract the base64 data from the data URL
          const base64Data = reader.result.split(',')[1];
          
          // Use the full path if it's from a directory upload
          const filePath = file.fullPath || file.name;
          
          resolve({
            name: filePath, // Use the full path including directory structure
            content: base64Data,
            type: file.type,
            size: file.size,
            isDirectory: file.isFromDirectory || false
          });
        };
        reader.onerror = error => reject(error);
      });
    });
    
    return Promise.all(filePromises);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    // Detailed validation with specific error messages
    if (!formData.name.trim()) {
      setError("Project name is required.");
      return;
    }
    if (!formData.vmId) {
      setError("Please select a virtual machine.");
      return;
    }
    if (!formData.path.trim()) {
      setError("Project path on VM is required.");
      return;
    }
    if (!formData.composeFile.trim()) {
      setError("Docker Compose file content cannot be empty.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Convert uploaded files to base64
      const encodedFiles = await filesToBase64(uploadedFiles);
      
      // Create a clean payload with exactly the fields the backend expects
      const payload = {
        name: formData.name.trim(),
        vmId: formData.vmId,
        path: formData.path.trim(),
        composeFile: formData.composeFile.trim(),
        description: formData.description || "",
        files: encodedFiles // Add the encoded files to the payload
      };
      
      console.log(`Submitting project with ${encodedFiles.length} additional files`);

      if (editProject) {
        await api.updateProject(editProject.id, payload);
      } else {
        await api.createProject(payload);
      }
      onSuccess(); // This will typically close the form and reload data on the parent page
    } catch (err) {
      console.error("Error saving Docker project:", err);
      setError(err.message || "Failed to save Docker Compose project.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onlineVMs = allVMs.filter(vm => vm.status === 'online');


  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xl flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-500" />
          {editProject ? "Edit Docker Compose Project" : "Add Docker Compose Project"}
        </CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </CardHeader>
      
      {onlineVMs.length === 0 && (
        <Alert className="mx-6 mb-4" variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No online virtual machines found. Please add an online virtual machine first.
          </AlertDescription>
        </Alert>
      )}
      
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
           {error && (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">Project Name</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="Web Application Stack"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="virtualMachine">Virtual Machine (must be Online)</Label>
            <Select 
              value={formData.vmId} 
              onValueChange={(value) => handleChange("vmId", value)}
              disabled={onlineVMs.length === 0}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select an online virtual machine" />
              </SelectTrigger>
              <SelectContent>
                {onlineVMs.map((vm) => (
                  <SelectItem key={vm.id} value={vm.id.toString()}> {/* Ensure value is string */}
                    {vm.name} ({vm.host})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
             {onlineVMs.length === 0 && <p className="text-xs text-red-500">No online VMs available to host projects.</p>}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="path">Project Path on VM</Label>
            <Input
              id="path"
              value={formData.path}
              onChange={(e) => handleChange("path", e.target.value)}
              placeholder="/home/user/docker/my-project"
            />
            <p className="text-xs text-gray-500">
              Absolute path to the directory where docker-compose.yml will be placed on the VM.
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="dockerComposeFile">Docker Compose File Content</Label>
            <Textarea
              id="dockerComposeFile"
              value={formData.composeFile}
              onChange={(e) => handleChange("composeFile", e.target.value)}
              className="font-mono text-sm"
              rows={10}
              placeholder="version: '3.8'\nservices:\n  web:\n    image: nginx:latest\n    ports:\n      - '80:80'"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="additionalFiles">Additional Files (Optional)</Label>
            <div className="border border-gray-200 dark:border-gray-800 rounded-md p-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    id="additionalFiles"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    multiple
                    webkitdirectory=""
                    directory=""
                    className="hidden"
                  />
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        // Remove directory attributes for file selection
                        if (fileInputRef.current) {
                          fileInputRef.current.removeAttribute('webkitdirectory');
                          fileInputRef.current.removeAttribute('directory');
                          fileInputRef.current.click();
                          // Add them back after click
                          setTimeout(() => {
                            if (fileInputRef.current) {
                              fileInputRef.current.setAttribute('webkitdirectory', '');
                              fileInputRef.current.setAttribute('directory', '');
                            }
                          }, 100);
                        }
                      }}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Select Files
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Select Directory
                    </Button>
                  </div>
                  <span className="text-xs text-gray-500">
                    These files will be copied to the Docker Compose project directory
                  </span>
                </div>
                
                {uploadedFiles.length > 0 && (
                  <div className="mt-2">
                    <Label className="text-xs mb-1 block">Selected Files: {uploadedFiles.length} files</Label>
                    <ScrollArea className="h-48 rounded-md border p-2">
                      <div className="space-y-2">
                        {uploadedFiles.map((file, index) => {
                          // Get display name - either full path or just filename
                          const displayName = file.fullPath || file.name;
                          // For directory files, get the folder structure
                          const pathParts = displayName.split('/');
                          const fileName = pathParts[pathParts.length - 1];
                          const folderPath = pathParts.length > 1 ? pathParts.slice(0, -1).join('/') + '/' : '';
                          
                          return (
                            <div key={index} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-900 rounded">
                              <div className="flex items-center gap-2 overflow-hidden">
                                <File className="h-4 w-4 flex-shrink-0 text-gray-500" />
                                <div className="flex flex-col overflow-hidden">
                                  <span className="text-sm truncate max-w-[300px]">{fileName}</span>
                                  {folderPath && (
                                    <span className="text-xs text-gray-500 truncate max-w-[300px]">{folderPath}</span>
                                  )}
                                </div>
                                <Badge variant="outline" className="flex-shrink-0 text-xs">
                                  {(file.size / 1024).toFixed(1)} KB
                                </Badge>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeFile(file.fullPath || file.name)}
                                className="flex-shrink-0 h-6 w-6 text-red-500"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Upload files that should be available in the Docker Compose project directory.
              These can be referenced in your docker-compose.yml for volume mounts.
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-2 pt-2">
          <Button 
            type="button" 
            variant="ghost" 
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting || onlineVMs.length === 0}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {editProject ? "Updating..." : "Adding..."}
              </>
            ) : (
              <>{editProject ? "Update Project" : "Add Project"}</>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
