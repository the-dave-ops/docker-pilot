
import React, { useState, useEffect } from "react";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Dialog, 
  DialogContent,
  DialogHeader,
  DialogTitle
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Container as ContainerIcon, 
  Search, 
  MoreVertical, 
  Terminal, 
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  PlayCircle,
  StopCircle,
  RotateCw,
  Layers,
  ExternalLink,
  Copy
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ContainerShell from "../components/containers/ContainerShell";

export default function ContainersPage() {
  const [containers, setContainers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectFilter, setSelectedProjectFilter] = useState("all");
  const [showLogsDialog, setShowLogsDialog] = useState(false);
  const [selectedContainerForLogs, setSelectedContainerForLogs] = useState(null);
  const [containerLogs, setContainerLogs] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showShellDialog, setShowShellDialog] = useState(false);
  const [selectedContainerForShell, setSelectedContainerForShell] = useState(null);
  const [currentUser, setCurrentUser] = useState(null); // Added state for current user

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserAndData = async () => {
        try {
            const user = await api.getCurrentUser();
            setCurrentUser(user); // Set current user

            const params = new URLSearchParams(location.search);
            const projectIdFromUrl = params.get('project_id');
            const containerIdFromUrl = params.get('container_id');

            if (projectIdFromUrl) {
                setSelectedProjectFilter(projectIdFromUrl);
            }
            // Pass user to loadInitialData if needed for role-based fetching decisions (though API service handles much of it)
            loadInitialData(projectIdFromUrl, containerIdFromUrl, user); 
        } catch (userError) {
            console.error("Failed to fetch current user:", userError);
            // Handle error, maybe redirect to login if critical
        }
    };
    fetchUserAndData();
  }, [location.search]); // Removed navigate from deps as it's stable, add other relevant states if they affect data loading logic directly


  const loadInitialData = async (projectId = null, containerId = null, user = null) => { // Added user param
    setLoading(true);
    setError(null);
    try {
      const filterProjectId = (projectId === "all" || !projectId) ? null : projectId;
      // The API calls (getContainers, getProjects) will use the user's context (token)
      // for backend filtering, or Base44 SDK will handle it.
      const [containerData, projectData] = await Promise.all([
        api.getContainers(filterProjectId),
        api.getProjects() 
      ]);

      // Fetch detailed status for each container if not already fresh
      const updatedContainers = await Promise.all(
        containerData.map(async (c) => {
          // Assuming api.getContainers returns a basic status. If not, or if a fresh status is needed:
          try {
            const statusInfo = await api.getContainerStatus(c.id); // c.id should be the unique DB ID
            return { ...c, status: statusInfo?.State?.Status || c.status || 'unknown', inspectData: statusInfo };
          } catch (statusErr) {
            console.warn(`Could not get fresh status for container ${c.name || c.id}:`, statusErr);
            return { ...c, status: c.status || 'unknown' }; // Fallback to existing status
          }
        })
      );

      setContainers(updatedContainers);
      setProjects(projectData);

      if (containerId) {
        const focusedContainer = updatedContainers.find(c => c.id.toString() === containerId);
        if (focusedContainer) {
           // Optionally auto-open logs or shell for focused container
           // For instance, if a 'view_logs' query param exists:
           // const params = new URLSearchParams(location.search);
           // if (params.get('view_logs') === 'true') viewLogs(focusedContainer);
        }
      }

    } catch (err) {
      console.error("Error loading container data:", err);
      setError(err.message || "Failed to load containers.");
    } finally {
      setLoading(false);
    }
  };

  const getProjectName = (projectId) => {
    if (!projectId) return "Unknown Project";
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : "Unknown Project";
  };

  const getVmForContainer = (container) => {
    const project = projects.find(p => p.id === container.docker_project_id);
    return project ? project.vm_name : "Unknown VM";
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'stopped': case 'exited': return <XCircle className="h-4 w-4 text-gray-500" />;
      case 'restarting': return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'error': case 'dead': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const handleContainerAction = async (containerId, action) => {
    setError(null);
    // Optimistic UI update could be done here for status
    try {
      switch (action) {
        case 'start': await api.startContainer(containerId); break;
        case 'stop': await api.stopContainer(containerId); break;
        case 'restart': await api.restartContainer(containerId); break;
        default: console.warn("Unknown container action:", action); return;
      }
      // Refresh data for the current filter
      loadInitialData(selectedProjectFilter === "all" ? null : selectedProjectFilter);
    } catch (err) {
      console.error(`Error ${action} container ${containerId}:`, err);
      setError(err.message || `Failed to ${action} container.`);
      // Refresh data even on error to get latest state
      loadInitialData(selectedProjectFilter === "all" ? null : selectedProjectFilter);
    }
  };

  const viewLogs = async (container) => {
    setSelectedContainerForLogs(container);
    setContainerLogs("Loading logs...");
    setShowLogsDialog(true);
    try {
      const logsData = await api.getContainerLogs(container.id);
      setContainerLogs(logsData.logs || "No logs available or an error occurred.");
    } catch (err) {
      console.error("Error loading container logs:", err);
      setContainerLogs(`Error loading logs: ${err.message}`);
    }
  };

  const openShell = (container) => {
    setSelectedContainerForShell(container);
    setShowShellDialog(true);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // Could add a toast notification here
  };

  const handleProjectFilterChange = (projectId) => {
    setSelectedProjectFilter(projectId);
    const searchParams = new URLSearchParams(location.search);
    if (projectId === "all") {
        searchParams.delete('project_id');
    } else {
        searchParams.set('project_id', projectId);
    }
    searchParams.delete('container_id'); // Clear specific container focus when changing project
    navigate({ search: searchParams.toString() });
    // Data reloads due to useEffect on location.search
  };

  // Filter containers based on search query, project filter, and status tab
  const clientFilteredContainers = containers.filter(container => {
    const matchesSearch = searchQuery
      ? container.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (container.service && container.service.toLowerCase().includes(searchQuery.toLowerCase())) ||
        container.image.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
      
    // Project filtering is now done by API via loadInitialData based on selectedProjectFilter
    
    const matchesStatus = activeTab === "all" || (container.status && container.status.toLowerCase() === activeTab);
    
    return matchesSearch && matchesStatus;
  });

  // Determine if shell access is allowed
  const canAccessShell = (container) => {
    if (!currentUser || !container) return false;
    if (currentUser.role === 'admin') return true; // Admins always have access
    return currentUser.subscriptionStatus === 'paying';
  };


  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col sm:flex-row justify-between gap-4 flex-wrap">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <Input
              placeholder="Search containers (client-side)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          
          <Select 
            value={selectedProjectFilter} 
            onValueChange={handleProjectFilterChange}
            disabled={loading}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by Project" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id.toString()}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Link to={createPageUrl("Projects")}>
            <Button variant="outline">
              <Layers className="h-4 w-4 mr-2" /> Manage Projects
            </Button>
          </Link>
        </div>
      </div>

      <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="running">Running</TabsTrigger>
          <TabsTrigger value="stopped">Stopped/Exited</TabsTrigger>
          <TabsTrigger value="error">Error/Dead</TabsTrigger>
        </TabsList>
      </Tabs>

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
              {clientFilteredContainers.length === 0 ? (
                <div className="p-6 text-center">
                  <ContainerIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-200">
                    {searchQuery || selectedProjectFilter !== "all" || activeTab !== "all"
                      ? "No matching containers" 
                      : "No containers found"}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {searchQuery || selectedProjectFilter !== "all" || activeTab !== "all"
                      ? "Try a different search term or filter." 
                      : "Start a Docker Compose project to see containers, or check your project/VM filter."}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="hidden md:table-cell">Image</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead className="hidden md:table-cell">VM</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clientFilteredContainers.map((container) => (
                      <TableRow key={container.id} className="group">
                        <TableCell className="font-medium">{container.name}</TableCell>
                        <TableCell className="hidden md:table-cell truncate max-w-[200px]">
                          {container.image}
                        </TableCell>
                        <TableCell>{getProjectName(container.projectId || container.docker_project_id)}</TableCell>
                        <TableCell className="hidden md:table-cell">{getVmForContainer(container)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant="outline" className="flex w-fit items-center gap-1">
                              {getStatusIcon(container.status)}
                              <span className="capitalize">{container.status || 'N/A'}</span>
                            </Badge>
                            {container.status_details && (
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {container.status_details}
                              </span>
                            )}
                            {container.ports && Array.isArray(container.ports) && container.ports.length > 0 && (
                              <div className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                                <span className="font-semibold">Ports:</span>{' '}
                                {container.ports.map((port, idx) => (
                                  <span key={idx} className="mr-2">
                                    {typeof port === 'string' ? port : 
                                     (port && port.PublicPort && port.PrivatePort) ? 
                                      `${port.PublicPort}:${port.PrivatePort}` : 
                                      JSON.stringify(port).replace(/[{}"]*/g, '')}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end items-center">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className={`text-gray-500 dark:text-gray-400 ${container.status === "running" ? 'hover:text-red-500 dark:hover:text-red-400' : 'hover:text-green-500 dark:hover:text-green-400'}`}
                              onClick={() => handleContainerAction(container.id, container.status === "running" ? "stop" : "start")}
                              title={container.status === "running" ? "Stop Container" : "Start Container"}
                              disabled={container.status === "restarting" || loading} // Disable if global loading
                            >
                              {container.status === "running" ? (
                                <StopCircle className="h-4 w-4" />
                              ) : (
                                <PlayCircle className="h-4 w-4" />
                              )}
                            </Button>
                            
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-gray-500 hover:text-blue-500 dark:text-gray-400 dark:hover:text-blue-400"
                              onClick={() => viewLogs(container)}
                              title="View Logs"
                            >
                              <Terminal className="h-4 w-4" />
                            </Button>
                            
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-gray-500 dark:text-gray-400 opacity-0 group-hover:opacity-100 focus:opacity-100">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem 
                                  onClick={() => handleContainerAction(container.id, container.status === "running" ? "stop" : "start")}
                                  disabled={container.status === "restarting" || loading}
                                >
                                  {container.status === "running" ? (
                                    <><StopCircle className="h-4 w-4 mr-2" /> Stop</>
                                  ) : (
                                    <><PlayCircle className="h-4 w-4 mr-2" /> Start</>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleContainerAction(container.id, "restart")}
                                  disabled={container.status !== "running" || loading}
                                >
                                  <RotateCw className="h-4 w-4 mr-2" /> Restart
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => openShell(container)}
                                  disabled={!canAccessShell(container) || container.status !== "running" || loading}
                                >
                                  <Terminal className="h-4 w-4 mr-2" /> Open Shell
                                  {!canAccessShell(container) && container.status === "running" && <span className="text-xs text-yellow-500 ml-1">(Pro)</span>}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => viewLogs(container)}>
                                  <Terminal className="h-4 w-4 mr-2" /> View Full Logs
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={async () => {
                                    try { 
                                      setLoading(true); // Indicate loading for this specific action
                                      await api.getContainerStatus(container.id); // This fetches and updates in api.js
                                      loadInitialData(selectedProjectFilter === "all" ? null : selectedProjectFilter); 
                                    }
                                    catch(e) { 
                                      alert('Failed to refresh status: '+e.message);
                                      setError(e.message || 'Failed to refresh status.');
                                    } finally {
                                      setLoading(false);
                                    }
                                }}>
                                  <RefreshCw className="h-4 w-4 mr-2" /> Refresh Status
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

      <Dialog open={showLogsDialog} onOpenChange={setShowLogsDialog}>
        <DialogContent className="sm:max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Terminal className="h-5 w-5" />
              Container Logs: {selectedContainerForLogs?.name}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex items-center justify-between my-2">
            <div className="flex items-center gap-2">
              {selectedContainerForLogs && (
                <Badge variant="outline" className="flex w-fit items-center gap-1">
                    {getStatusIcon(selectedContainerForLogs.status)}
                    <span className="capitalize">{selectedContainerForLogs.status || 'N/A'}</span>
                </Badge>
              )}
              <span className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                {selectedContainerForLogs?.image}
              </span>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8"
                onClick={() => copyToClipboard(containerLogs)}
                disabled={!containerLogs || containerLogs.startsWith("Loading") || containerLogs.startsWith("Error")}
              >
                <Copy className="h-4 w-4 mr-1" /> Copy
              </Button>
            </div>
          </div>
          
          <div className="overflow-y-auto flex-grow mt-2">
            <pre className="bg-black text-green-400 p-4 rounded-md text-sm font-mono whitespace-pre-wrap h-[400px] overflow-y-auto">
              {containerLogs}
            </pre>
          </div>
        </DialogContent>
      </Dialog>

    {selectedContainerForShell && (
      <ContainerShell
        container={selectedContainerForShell}
        project={projects.find(p => p.id === selectedContainerForShell.docker_project_id || selectedContainerForShell.projectId)}
        isOpen={showShellDialog}
        onClose={() => { setShowShellDialog(false); setSelectedContainerForShell(null); }}
        apiExecuteCommand={api}
        canAccessShell={canAccessShell(selectedContainerForShell)} // Pass down the check
      />
    )}
    </div>
  );
}
