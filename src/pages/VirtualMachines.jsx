
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { createPageUrl } from "@/utils";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog, 
  DialogContent,
  DialogTrigger,
  DialogTitle
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  Server, 
  Plus, 
  Search, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Layers, 
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

import VMForm from "../components/virtual-machines/VMForm"; 
import { Alert, AlertDescription } from "@/components/ui/alert"; // Keep AlertDescription

export default function VirtualMachines() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  // No need for projectsCountMap here as projects are not directly displayed per VM in this view.
  // If you need project counts on this page, you'd fetch projects and calculate as before.
  const [searchQuery, setSearchQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingVM, setEditingVM] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [vmToDelete, setVmToDelete] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const vmIdFromUrl = params.get('vm_id'); // Changed from 'id' to 'vm_id' for consistency
    loadData(vmIdFromUrl); // Pass vmId if present
  }, [location.search]); // Reload if query params change (e.g., navigated from Dashboard)

  const loadData = async (focusVmId = null) => {
    try {
      setLoading(true);
      setError(null);
      const vmData = await api.getVMs();
      
      // The API service's getVMs might already include status or test it.
      // If not, and if testVMConnection is still needed per VM:
      const updatedMachines = await Promise.all(
        vmData.map(async (vm) => {
          // Only test connection if status is not already 'online' or 'maintenance'
          // to avoid excessive tests if the API already returns a fresh status.
          if (vm.status !== 'online' && vm.status !== 'maintenance') { 
            try {
              const connectionTestResult = await api.testVMConnection(vm.id);
              return { ...vm, status: connectionTestResult.vm_status || 'offline' };
            } catch (connErr) {
              console.warn(`Connection test failed for VM ${vm.name}:`, connErr);
              return { ...vm, status: 'offline' }; 
            }
          }
          return vm; // Return as is if status is already good or not testing
        })
      );
      setMachines(updatedMachines);

      // If focusing on a VM, you might want to scroll to it or highlight it.
      // For now, just ensuring it's loaded.
      if (focusVmId) {
        const focused = updatedMachines.find(vm => vm.id.toString() === focusVmId);
        // if (focused) { /* ... logic to highlight/scroll ... */ }
      }

    } catch (err) {
      console.error("Error loading data:", err);
      setError(err.message || "Failed to load virtual machines.");
    } finally {
      setLoading(false);
    }
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditingVM(null); // Clear editingVM after successful save
    loadData(); // Reload data after add/edit
  }

  const handleEdit = (vm) => {
    setEditingVM(vm);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!vmToDelete) return;
    setError(null); // Clear previous error
    try {
      // Backend should handle checks for running containers/projects if it's a hard delete.
      // Or, frontend can do a preliminary check. For simplicity, relying on backend or cascade.
      await api.deleteVM(vmToDelete.id);
      setVmToDelete(null);
      setDeleteDialogOpen(false);
      loadData(); // Refresh list
    } catch (err) {
      console.error("Error deleting VM:", err);
      setError(err.message || "Failed to delete VM. It might have associated projects or containers.");
    }
  };

  const confirmDelete = (vm) => {
    setError(null); // Clear error when opening dialog
    setVmToDelete(vm);
    setDeleteDialogOpen(true);
  };

  const filteredMachines = searchQuery
    ? machines.filter(vm => 
        vm.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        vm.host.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (vm.description && vm.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : machines;

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'online':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'offline':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'maintenance':
        return <RefreshCw className="h-4 w-4 text-yellow-500" />; // Consider a different icon for maintenance
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />; // For unknown or undefined status
    }
  };

  const getProjectsCountForVm = async (vmId) => {
    try {
      const projects = await api.getProjects(vmId);
      return projects.length;
    } catch (err) {
      console.error(`Failed to get project count for VM ${vmId}`, err);
      return 0; // Return 0 on error
    }
  };

  // Since getProjectsCountForVm is async, we can't use it directly in map.
  // It's better to fetch all projects once and count, or display a loading state per count.
  // For simplicity, this example won't show live project counts per VM in the table directly
  // but will navigate to a filtered project list.

  const navigateToProjects = (vmId) => {
    navigate(`${createPageUrl("Projects")}?vm_id=${vmId}`); // Pass vm_id as query param
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
          <Input
            placeholder="Search machines..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <Dialog open={formOpen} onOpenChange={(isOpen) => { setFormOpen(isOpen); if(!isOpen) setEditingVM(null); }}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingVM(null); setFormOpen(true);}}>
              <Plus className="h-4 w-4 mr-2" /> Add VM
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogTitle className="text-xl font-semibold mb-4">
              {editingVM ? 'Edit Virtual Machine' : 'Add Virtual Machine'}
            </DialogTitle>
            <VMForm 
              onClose={() => { setFormOpen(false); setEditingVM(null);}}
              editVM={editingVM}
              onSuccess={handleFormSuccess} // Use new handler
            />
          </DialogContent>
        </Dialog>
      </div>
      
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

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
              {filteredMachines.length === 0 ? (
                <div className="p-6 text-center">
                  <Server className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-200">
                    {searchQuery ? "No matching machines" : "No virtual machines"}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {searchQuery 
                      ? "Try a different search term" 
                      : "Add a virtual machine to start managing Docker Compose deployments."}
                  </p>
                  {!searchQuery && (
                    <div className="mt-6">
                      <Button onClick={() => {setEditingVM(null); setFormOpen(true);}}>
                        <Plus className="h-4 w-4 mr-2" /> Add VM
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Host</TableHead>
                      <TableHead className="hidden md:table-cell">OS</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Projects</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMachines.map((vm) => (
                      <TableRow key={vm.id} className="group">
                        <TableCell className="font-medium">{vm.name}</TableCell>
                        <TableCell>{vm.host}</TableCell>
                        <TableCell className="hidden md:table-cell">{vm.os || "Unknown"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="flex w-fit items-center gap-1">
                            {getStatusIcon(vm.status)}
                            <span className="capitalize">{vm.status || "Unknown"}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <Button 
                            variant="link" // Changed to link for better UX
                            size="sm" 
                            className="h-8 px-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                            onClick={() => navigateToProjects(vm.id)}
                          >
                            <Layers className="h-4 w-4 mr-1" />
                            View Projects
                          </Button>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 focus:opacity-100">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEdit(vm)}>
                                <Edit className="h-4 w-4 mr-2" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => navigateToProjects(vm.id)}>
                                <Layers className="h-4 w-4 mr-2" /> View Projects
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-red-600 dark:text-red-400 hover:!bg-red-50 dark:hover:!bg-red-900/50"
                                onClick={() => confirmDelete(vm)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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

      <Dialog open={deleteDialogOpen} onOpenChange={(isOpen) => { if (!isOpen) setError(null); setDeleteDialogOpen(isOpen);}}>
        <DialogContent className="sm:max-w-md">
          <div className="p-4">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-red-100 dark:bg-red-900 p-3 rounded-full">
                 <AlertTriangle className="h-6 w-6 text-red-500 dark:text-red-400" />
              </div>
            </div>
            <h2 className="text-lg font-semibold text-center">Delete Virtual Machine?</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 text-center">
              Are you sure you want to delete <span className="font-semibold">{vmToDelete?.name}</span>? 
              This action cannot be undone.
            </p>
            {error && (
                <Alert variant="destructive" className="mt-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => {setDeleteDialogOpen(false); setError(null);}}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
