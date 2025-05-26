
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { createPageUrl } from "@/utils";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog, 
  DialogContent,
  DialogTrigger 
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Layers, 
  Plus, 
  Search, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Server,
  FileCode,
  Terminal,
  CheckCircle,
  XCircle,
  AlertTriangle,
  PlayCircle,
  StopCircle,
  RefreshCw
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DockerComposeForm from "../components/projects/DockerComposeForm";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [selectedVmFilter, setSelectedVmFilter] = useState("all");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const vmIdFromUrl = params.get('vm_id');
    if (vmIdFromUrl) {
      setSelectedVmFilter(vmIdFromUrl);
    }
    loadInitialData(vmIdFromUrl);
  }, [location.search]);

  const loadInitialData = async (vmId = null) => {
    setLoading(true);
    setError(null);
    try {
      const projectFilterVmId = (vmId === "all" || !vmId) ? null : vmId;
      const [projectData, vmData] = await Promise.all([
        api.getProjects(projectFilterVmId),
        api.getVMs() // Fetch all VMs for the filter dropdown and VM name resolution
      ]);
      setProjects(projectData);
      setMachines(vmData);
    } catch (err) {
      console.error("Error loading project data:", err);
      setError(err.message || "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditingProject(null);
    loadInitialData(selectedVmFilter === "all" ? null : selectedVmFilter);
  };

  const handleEdit = (project) => {
    setEditingProject(project);
    setFormOpen(true);
  };

  const confirmDelete = (project) => {
    setProjectToDelete(project);
    setDeleteDialogOpen(true);
  };

  const handleDeleteProject = async () => {
    if (!projectToDelete) return;
    setError(null);
    try {
      await api.deleteProject(projectToDelete.id);
      setDeleteDialogOpen(false);
      setProjectToDelete(null);
      loadInitialData(selectedVmFilter === "all" ? null : selectedVmFilter);
    } catch (err) {
      console.error("Error deleting project:", err);
      setError(err.message || "Failed to delete project. It might have running containers or other dependencies.");
    }
  };

  const getVmName = (vmId) => {
    const vm = machines.find(m => m.id === vmId);
    return vm ? vm.name : "Unknown VM";
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'stopped': return <XCircle className="h-4 w-4 text-gray-500" />;
      case 'partial': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'error': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const navigateToEditor = (projectId) => {
    navigate(`${createPageUrl("Editor")}?project_id=${projectId}`);
  };

  const navigateToLogs = (projectId) => {
    navigate(`${createPageUrl("Containers")}?project_id=${projectId}`);
  };

  const toggleProjectStatus = async (project) => {
    setError(null);
    // Consider adding a loading state for the specific project item being toggled
    // For now, global loading will be used by loadInitialData
    try {
      if (project.status === "running") {
        await api.stopProject(project.id);
      } else {
        // Could be 'stopped', 'error', 'partial'. In all these cases, we want to try deploying.
        await api.deployProject(project.id);
      }
      loadInitialData(selectedVmFilter === "all" ? null : selectedVmFilter); // Refresh after action
    } catch (err) {
      console.error("Error toggling project status:", err);
      setError(err.message || "Failed to toggle project status.");
      loadInitialData(selectedVmFilter === "all" ? null : selectedVmFilter); // Refresh even on error to get latest state
    }
  };

  const handleVmFilterChange = (vmId) => {
    setSelectedVmFilter(vmId);
    const searchParams = new URLSearchParams(location.search);
    if (vmId === "all") {
        searchParams.delete('vm_id');
    } else {
        searchParams.set('vm_id', vmId);
    }
    navigate({ search: searchParams.toString() });
  };

  const filteredProjects = projects.filter(p => 
    searchQuery ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <Input
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          
          <Select 
            value={selectedVmFilter} 
            onValueChange={handleVmFilterChange}
            disabled={loading}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by VM" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All VMs</SelectItem>
              {machines.map((vm) => (
                <SelectItem key={vm.id} value={vm.id.toString()}>
                  {vm.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <Dialog open={formOpen} onOpenChange={(isOpen) => {setFormOpen(isOpen); if (!isOpen) setEditingProject(null);}}>
          <DialogTrigger asChild>
            <Button onClick={() => {setEditingProject(null); setFormOpen(true);}}>
              <Plus className="h-4 w-4 mr-2" /> Add Project
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <DockerComposeForm 
              onClose={() => {setFormOpen(false); setEditingProject(null);}}
              editProject={editingProject}
              onSuccess={handleFormSuccess}
              allVMs={machines} 
              preSelectedVmId={selectedVmFilter !== "all" ? selectedVmFilter : null}
            />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6">
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex justify-between items-center">
                    <div>
                      <Skeleton className="h-5 w-40 mb-2" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                    <Skeleton className="h-8 w-16" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {filteredProjects.length === 0 ? (
                <div className="p-6 text-center">
                  <Layers className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-200">
                    {searchQuery || selectedVmFilter !== "all" 
                      ? "No matching projects" 
                      : "No Docker Compose projects"}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {searchQuery || selectedVmFilter !== "all"
                      ? "Try a different search term or filter, or add a project to the selected VM." 
                      : "Add a Docker Compose project to get started."}
                  </p>
                  <div className="mt-6">
                    <Button onClick={() => {setEditingProject(null); setFormOpen(true);}}>
                      <Plus className="h-4 w-4 mr-2" /> Add Project
                    </Button>
                  </div>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="hidden md:table-cell">Path</TableHead>
                      <TableHead>Virtual Machine</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProjects.map((project) => (
                      <TableRow key={project.id} className="group">
                        <TableCell className="font-medium">{project.name}</TableCell>
                        <TableCell className="hidden md:table-cell">{project.path}</TableCell>
                        <TableCell>{getVmName(project.virtualMachineId || project.virtual_machine_id)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="flex w-fit items-center gap-1">
                            {getStatusIcon(project.status)}
                            <span className="capitalize">{project.status || 'N/A'}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end items-center">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className={`text-gray-500 dark:text-gray-400 ${project.status === "running" ? 'hover:text-red-500 dark:hover:text-red-400' : 'hover:text-green-500 dark:hover:text-green-400'}`}
                              onClick={() => toggleProjectStatus(project)}
                              title={project.status === "running" ? "Stop Project" : "Start/Deploy Project"}
                              disabled={loading} // Disable during global loads or specific project item loading state
                            >
                              {project.status === "running" ? (
                                <StopCircle className="h-4 w-4" />
                              ) : (
                                <PlayCircle className="h-4 w-4" />
                              )}
                            </Button>
                            
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-gray-500 dark:text-gray-400 opacity-0 group-hover:opacity-100 focus:opacity-100">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEdit(project)}>
                                  <Edit className="h-4 w-4 mr-2" /> Edit Project Info
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => navigateToEditor(project.id)}>
                                  <FileCode className="h-4 w-4 mr-2" /> Edit Compose File
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => navigateToLogs(project.id)}>
                                  <Terminal className="h-4 w-4 mr-2" /> View Project Containers/Logs
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={async () => {
                                    try { 
                                      setLoading(true); // Indicate loading for this specific action
                                      await api.syncProjectContainers(project.id); 
                                      alert('Containers synced successfully!'); 
                                      loadInitialData(selectedVmFilter === "all" ? null : selectedVmFilter); 
                                    }
                                    catch(e) { 
                                      alert('Failed to sync containers: '+e.message);
                                      setError(e.message || 'Failed to sync containers.');
                                    } finally {
                                      setLoading(false);
                                    }
                                }}>
                                  <RefreshCw className="h-4 w-4 mr-2" /> Sync Containers
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  className="text-red-600 dark:text-red-400 hover:!bg-red-50 dark:hover:!bg-red-900/50"
                                  onClick={() => confirmDelete(project)}
                                >
                                  <Trash2 className="h-4 w-4 mr-2" /> Delete Project
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={(isOpen) => { if(!isOpen) setError(null); setDeleteDialogOpen(isOpen);}}>
        <DialogContent className="sm:max-w-md">
          <div className="p-4">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-red-100 dark:bg-red-900 p-3 rounded-full">
                <AlertTriangle className="h-6 w-6 text-red-500 dark:text-red-400" />
              </div>
            </div>
            <h2 className="text-lg font-semibold text-center">Delete Docker Compose Project?</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center">
              Are you sure you want to delete <span className="font-semibold">{projectToDelete?.name}</span>? 
              This action may also attempt to stop and remove its containers from the Docker host and database. It cannot be undone.
            </p>
             {error && projectToDelete && (
                <Alert variant="destructive" className="mt-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => {setDeleteDialogOpen(false); setError(null);}}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteProject}>
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
