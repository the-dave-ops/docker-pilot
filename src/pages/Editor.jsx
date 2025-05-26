
import React, { useState, useEffect } from "react";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { FileCode, Save, RotateCw, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from 'lucide-react';
import Editor from "@monaco-editor/react";

export default function EditorPage() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectContent, setProjectContent] = useState(""); // docker-compose.yml content
  const [originalContent, setOriginalContent] = useState("");
  const [loading, setLoading] = useState(true); // General loading for projects list
  const [contentLoading, setContentLoading] = useState(false); // Loading for specific project content
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const location = useLocation();

  useEffect(() => {
    loadProjects();
    const params = new URLSearchParams(location.search);
    const projectIdFromUrl = params.get('project_id');
    if (projectIdFromUrl) {
      setSelectedProjectId(projectIdFromUrl);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectContent(selectedProjectId);
    } else {
      setProjectContent("");
      setOriginalContent("");
      setHasChanges(false);
    }
  }, [selectedProjectId]);

  const loadProjects = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (err) {
      console.error("Error loading projects:", err);
      setError("Failed to load projects list.");
    } finally {
      setLoading(false);
    }
  };

  const loadProjectContent = async (projectId) => {
    setContentLoading(true);
    setError("");
    try {
      const project = await api.getProjectById(projectId);
      if (project) {
        // Handle both field names for backward compatibility
        const composeFileContent = project.composeFile || project.docker_compose_file || "";
        console.log("Loaded project content:", {
          project,
          composeFileContent,
          fieldNames: Object.keys(project)
        });
        setProjectContent(composeFileContent);
        setOriginalContent(composeFileContent);
        setHasChanges(false);
      } else {
        setError("Project not found.");
        setProjectContent("");
        setOriginalContent("");
      }
    } catch (err) {
      console.error("Error loading project content:", err);
      setError("Failed to load project content.");
      setProjectContent("");
      setOriginalContent("");
    } finally {
      setContentLoading(false);
    }
  };

  // Note: handleContentChange is now handled directly in the Editor component's onChange prop

  const saveChanges = async () => {
    if (!selectedProjectId || !hasChanges) return;
    setSaving(true);
    setSaved(false); // Reset saved state
    setError("");
    try {
      // The project object for update might not need all fields,
      // depends on backend PATCH/PUT implementation.
      // Assuming backend can handle just the docker_compose_file update.
      // If full project object is needed:
      // const projectToUpdate = projects.find(p => p.id.toString() === selectedProjectId);
      // if (!projectToUpdate) { /* ... error ... */ }
      // const updatedData = { ...projectToUpdate, docker_compose_file: projectContent };
      // delete updatedData.vm_name; // Remove joined field if present and not part of project entity
      
      // Deploy the project with the updated compose file
      // This ensures the file is both updated in the database and on the VM
      await api.updateProject(selectedProjectId, { 
        composeFile: projectContent,
        // Include both field names to ensure compatibility
        docker_compose_file: projectContent
      });
      
      // Force deploy the project to ensure changes take effect on the VM
      const deployResult = await api.deployProject(selectedProjectId);
      if (!deployResult.success) {
        throw new Error(`Deployment failed: ${deployResult.message}`);
      }

      setOriginalContent(projectContent);
      setHasChanges(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error("Error saving changes:", err);
      setError("Failed to save changes: " + (err.message || "Server error"));
    } finally {
      setSaving(false);
    }
  };

  const resetChanges = () => {
    setProjectContent(originalContent);
    setHasChanges(false);
    setError("");
  };
  
  const selectedProjectDetails = projects.find(p => p.id.toString() === selectedProjectId);


  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <FileCode className="w-6 h-6 mr-2 text-blue-500" />
            Docker Compose Editor
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            Edit and save Docker Compose files for your projects.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          <Select
            value={selectedProjectId}
            onValueChange={setSelectedProjectId}
            disabled={loading || projects.length === 0}
          >
            <SelectTrigger className="w-full sm:w-[220px]">
              <SelectValue placeholder="Select a project" />
            </SelectTrigger>
            <SelectContent>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id.toString()}>
                  {project.name} ({project.vm_name || 'N/A VM'})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={resetChanges}
              disabled={!hasChanges || saving || contentLoading}
              title="Reset Changes"
            >
              <RotateCw className="h-4 w-4" />
            </Button>
            
            <Button
              onClick={saveChanges}
              disabled={!hasChanges || saving || contentLoading}
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin mr-2 h-4 w-4" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
      
      {error && (
         <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!selectedProjectId ? (
        <Card>
          <CardContent className="p-8 text-center">
            <FileCode className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
            <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-gray-200">
              No project selected
            </h3>
            <p className="mt-1 text-gray-500 dark:text-gray-400">
              {loading ? "Loading projects..." : (projects.length === 0 ? "No projects available." : "Select a project from the dropdown to edit its Docker Compose file.")}
            </p>
             { !loading && projects.length === 0 &&
                <div className="mt-6">
                    <Link to={createPageUrl("Projects")}>
                        <Button variant="outline">
                        Create a Project
                        </Button>
                    </Link>
                </div>
            }
          </CardContent>
        </Card>
      ) : contentLoading ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
          </CardHeader>
          <CardContent className="flex justify-center items-center h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {saved && (
            <Alert variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              <CheckCircle className="h-5 w-5" />
              <AlertDescription>Changes saved successfully!</AlertDescription>
            </Alert>
          )}
          
          {hasChanges && !saved && (
             <Alert variant="default" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              <AlertTriangle className="h-5 w-5" />
              <AlertDescription>You have unsaved changes.</AlertDescription>
            </Alert>
          )}
          
          <Card>
            <CardHeader className="p-4 border-b">
              <CardTitle>
                Editing: {selectedProjectDetails?.name || '...'} on {selectedProjectDetails?.vm_name || '...'}
              </CardTitle>
               <CardDescription>Path on VM: {selectedProjectDetails?.path || '...'}</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="w-full h-[600px] border-0">
                <Editor
                  height="600px"
                  defaultLanguage="yaml"
                  language="yaml"
                  value={projectContent}
                  onChange={(value) => {
                    const newContent = value || "";
                    setProjectContent(newContent);
                    setHasChanges(newContent !== originalContent);
                    setSaved(false); // Clear saved message on change
                    setError(""); // Clear error on change
                    console.log("Content changed, hasChanges:", newContent !== originalContent);
                  }}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: true },
                    scrollBeyondLastLine: false,
                    fontSize: 14,
                    wordWrap: "on",
                    automaticLayout: true,
                    lineNumbers: "on",
                    tabSize: 2,
                    insertSpaces: true,
                    formatOnPaste: true,
                    formatOnType: true
                  }}
                />  
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
