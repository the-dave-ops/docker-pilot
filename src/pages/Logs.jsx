
import React, { useState, useEffect, useRef } from "react";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import {
  Terminal,
  RotateCw,
  Copy,
  CheckCircle,
  FileDown, // Renamed from Download to match lucide
  ChevronsDown,
  Container as ContainerIconLucide, // Aliased to avoid conflict
  XCircle,
  AlertTriangle,
  RefreshCw as RefreshCwIcon // Aliased for clarity if RefreshCw also used as component
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLocation } from "react-router-dom";


export default function LogsPage() { // Renamed
  const [allContainers, setAllContainers] = useState([]); // All containers for dropdowns
  const [projects, setProjects] = useState([]); // For project filter
  
  const [selectedProjectId, setSelectedProjectId] = useState("all");
  const [selectedContainerId, setSelectedContainerId] = useState(""); // This will be Docker ID
  
  const [loadingContainers, setLoadingContainers] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logs, setLogs] = useState("");
  const [error, setError] = useState("");

  const [copied, setCopied] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [refreshIntervalId, setRefreshIntervalId] = useState(null);
  const [isRefreshingManually, setIsRefreshingManually] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredLogs, setFilteredLogs] = useState('');
  const logsEndRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const projectIdFromUrl = params.get('project_id');
    const containerIdFromUrl = params.get('container_id'); // Expect Docker ID

    if (projectIdFromUrl) setSelectedProjectId(projectIdFromUrl);
    if (containerIdFromUrl) setSelectedContainerId(containerIdFromUrl);
    
    loadInitialDropdownData(projectIdFromUrl, containerIdFromUrl);

    return () => {
      if (refreshIntervalId) clearInterval(refreshIntervalId);
    };
  }, []); // Initial load for dropdowns

  useEffect(() => {
    if (selectedContainerId) {
      fetchContainerLogs(selectedContainerId);
    } else {
      setLogs("Please select a container to view its logs.");
    }
  }, [selectedContainerId]); // Fetch logs when selected container changes

  useEffect(() => {
    if (autoRefresh && selectedContainerId) {
      const interval = setInterval(() => {
        if (!isRefreshingManually && !loadingLogs) { // Don't auto-refresh if manual refresh or initial load is in progress
             fetchContainerLogs(selectedContainerId, true); // Pass true for silent refresh
        }
      }, 5000); // Refresh every 5 seconds
      setRefreshIntervalId(interval);
      return () => clearInterval(interval);
    } else if (refreshIntervalId) {
      clearInterval(refreshIntervalId);
      setRefreshIntervalId(null);
    }
  }, [autoRefresh, selectedContainerId, isRefreshingManually, loadingLogs]);


  const loadInitialDropdownData = async (initialProjectId, initialContainerId) => {
    setLoadingContainers(true);
    setError("");
    try {
      const [projectData, containerData] = await Promise.all([
        api.getProjects(),
        api.getContainers(initialProjectId === "all" ? null : initialProjectId) // Load containers for initial project filter
      ]);
      setProjects(projectData);
      setAllContainers(containerData);

      if (initialContainerId && containerData.some(c => c.id === initialContainerId)) {
        setSelectedContainerId(initialContainerId);
      } else if (containerData.length > 0 && !initialContainerId) {
         // If no specific container is targetted, select the first one from the (potentially filtered) list
        setSelectedContainerId(containerData[0].id);
      } else if (containerData.length === 0 && initialProjectId && initialProjectId !== "all") {
        setLogs(`No containers found for project: ${projects.find(p=>p.id.toString() === initialProjectId)?.name || initialProjectId}.`);
        setSelectedContainerId("");
      } else if (containerData.length === 0) {
        setLogs("No containers available.");
        setSelectedContainerId("");
      }

    } catch (err) {
      console.error("Error loading initial data:", err);
      setError("Failed to load projects or containers list.");
    } finally {
      setLoadingContainers(false);
    }
  };
  
  const handleProjectFilterChange = async (projectId) => {
    setSelectedProjectId(projectId);
    setSelectedContainerId(""); // Reset container selection
    setLogs("Fetching containers for selected project...");
    setLoadingContainers(true); // For container dropdown
    setError("");
    try {
        const containerData = await api.getContainers(projectId === "all" ? null : projectId);
        setAllContainers(containerData);
        if (containerData.length > 0) {
            setSelectedContainerId(containerData[0].id); // Auto-select first container
        } else {
            setLogs(projectId === "all" ? "No containers available." : `No containers in project: ${projects.find(p=>p.id.toString() === projectId)?.name || projectId}.`);
        }
    } catch (err) {
        setError("Failed to load containers for the selected project.");
        setAllContainers([]);
    } finally {
        setLoadingContainers(false);
    }
  };


  const filterLogs = (logContent, term) => {
    if (!term.trim()) return logContent;
    const lines = logContent.split('\n');
    const filtered = lines.filter(line => 
      line.toLowerCase().includes(term.toLowerCase())
    );
    return filtered.join('\n');
  };

  const fetchContainerLogs = async (containerId, silent = false) => {
    if (!containerId) return;
    
    if (!silent) setLoadingLogs(true);
    
    try {
      const logData = await api.getContainerLogs(containerId);
      setLogs(logData);
      setFilteredLogs(filterLogs(logData, searchTerm));
      setError("");
      
      // Scroll to bottom if not auto-refreshing
      if (!silent) {
        setTimeout(() => {
          scrollToBottom();
        }, 100);
      }
    } catch (err) {
      console.error("Error fetching logs:", err);
      setError(`Failed to load logs: ${err.message}`);
      setLogs("");
      setFilteredLogs("");
    } finally {
      setLoadingLogs(false);
      setIsRefreshingManually(false);
    }
  };

  useEffect(() => {
    if (logs) {
      setFilteredLogs(filterLogs(logs, searchTerm));
    }
  }, [searchTerm, logs]);

  const handleRefreshManually = async () => {
    if (!selectedContainerId) return;
    setIsRefreshingManually(true);
    await fetchContainerLogs(selectedContainerId);
    setIsRefreshingManually(false);
  };

  const copyToClipboard = () => {
    if(logs && !logs.startsWith("Loading") && !logs.startsWith("Please select")) {
        navigator.clipboard.writeText(logs);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadLogs = () => {
     if(logs && !logs.startsWith("Loading") && !logs.startsWith("Please select")) {
        const blob = new Blob([logs], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        
        const container = allContainers.find(c => c.id === selectedContainerId);
        const fileName = container ? `${container.name}_logs.txt` : "container_logs.txt";
        
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => { // Allow DOM to update
        logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const getStatusIcon = (status) => {
    // ... (same as in Containers page)
     switch (status) {
      case 'running': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'stopped': case 'exited': return <XCircle className="h-4 w-4 text-gray-500" />;
      case 'restarting': return <RefreshCwIcon className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'error': case 'dead': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };
  
  const currentContainer = allContainers.find(c => c.id === selectedContainerId);
  const currentProject = currentContainer ? projects.find(p => p.id === currentContainer.docker_project_id) : null;


  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Terminal className="w-6 h-6 mr-2 text-blue-500" />
            Container Logs
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            View and monitor logs from your Docker containers
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <Select
            value={selectedProjectId}
            onValueChange={handleProjectFilterChange}
            disabled={loadingContainers || projects.length === 0}
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All Projects" />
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
          
          <Select
            value={selectedContainerId}
            onValueChange={setSelectedContainerId}
            disabled={loadingContainers || allContainers.length === 0}
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Select container" />
            </SelectTrigger>
            <SelectContent>
              {allContainers.map((container) => (
                <SelectItem key={container.id} value={container.id}>
                  {container.name} ({container.service})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
       {error && (
         <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loadingContainers && !currentContainer ? (
        <Card>
          <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
          <CardContent className="flex justify-center items-center h-[400px]">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </CardContent>
        </Card>
      ) : !selectedContainerId ? (
        <Card>
          <CardContent className="p-8 text-center">
            <ContainerIconLucide className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
            <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-gray-200">
              No container selected
            </h3>
            <p className="mt-1 text-gray-500 dark:text-gray-400">
              {allContainers.length === 0 && selectedProjectId !== "all"
                ? `No containers in project: ${projects.find(p=>p.id.toString() === selectedProjectId)?.name || selectedProjectId}.`
                : (allContainers.length === 0 ? "No containers available." : "Select a container to view its logs.")
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="p-4 border-b flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <CardTitle className="flex items-center gap-2 mb-1">
                  <ContainerIconLucide className="h-5 w-5 text-blue-500" />
                  {currentContainer?.name}
                </CardTitle>
                <div className="flex flex-wrap gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <span>{currentContainer?.image}</span>
                  <span>•</span>
                  <span>Project: {currentProject?.name || 'N/A'}</span>
                  <span>•</span>
                  <span>VM: {currentProject?.vm_name || 'N/A'}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2 flex-wrap">
                {currentContainer && (
                  <Badge variant="outline" className="flex w-fit items-center gap-1">
                    {getStatusIcon(currentContainer.status)}
                    <span className="capitalize">{currentContainer.status}</span>
                  </Badge>
                )}
                
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleRefreshManually}
                    disabled={isRefreshingManually || loadingLogs}
                  >
                    {isRefreshingManually || loadingLogs ? (
                      <RotateCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <RotateCw className="h-4 w-4 mr-1" />
                    )}
                    {isRefreshingManually || loadingLogs ? "" : "Refresh"}
                  </Button>
                  
                  <Button
                    variant={autoRefresh ? "default" : "outline"}
                    size="sm"
                    onClick={() => setAutoRefresh(!autoRefresh)}
                  >
                    <RefreshCwIcon className={`h-4 w-4 mr-1 ${autoRefresh ? 'animate-spin-slow' : ''}`} />
                    {autoRefresh ? "Auto: On" : "Auto-Refresh"}
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyToClipboard}
                    disabled={!logs || logs.startsWith("Loading")}
                  >
                    {copied ? (
                      <><CheckCircle className="h-4 w-4 mr-1 text-green-500" />Copied</>
                    ) : (
                      <><Copy className="h-4 w-4 mr-1" />Copy</>
                    )}
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadLogs}
                    disabled={!logs || logs.startsWith("Loading")}
                  >
                    <FileDown className="h-4 w-4 mr-1" />Download
                  </Button>
                  
                  <Button variant="ghost" size="sm" onClick={scrollToBottom}>
                    <ChevronsDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <Tabs defaultValue="logs"> {/* Can add more tabs like Container Info if needed */}
              <div className="p-4 border-b">
                <TabsList><TabsTrigger value="logs">Logs</TabsTrigger></TabsList>
              </div>
              <TabsContent value="logs" className="m-0">
                <CardContent className="p-0">
                  <div className="relative">
                    {/* Search Box */}
                    <div className="p-3 border-b bg-gray-50 dark:bg-gray-800">
                      <div className="relative max-w-md">
                        <input
                          type="text"
                          placeholder="Search logs..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                          disabled={!logs || loadingLogs}
                        />
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                        </div>
                        {searchTerm && (
                          <button
                            onClick={() => setSearchTerm('')}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100"
                          >
                            <XCircle className="h-5 w-5" />
                          </button>
                        )}
                      </div>
                      {searchTerm && (
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {filteredLogs.split('\n').filter(Boolean).length} line{filteredLogs.split('\n').filter(Boolean).length !== 1 ? 's' : ''} found
                        </div>
                      )}
                    </div>
                    
                    {/* Logs Display */}
                    <pre className="bg-black text-green-400 p-4 rounded-b-md text-sm font-mono whitespace-pre-wrap overflow-y-auto h-[550px]">
                      {loadingLogs ? (
                        <div className="flex justify-center items-center h-full">
                          <Loader2 className="w-6 h-6 animate-spin text-gray-500" />
                        </div>
                      ) : filteredLogs ? (
                        filteredLogs
                      ) : (
                        <span className="text-gray-600">No logs available or an error occurred.</span>
                      )}
                      <div ref={logsEndRef} />
                    </pre>
                  </div>
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>
        </>
      )}
    </div>
  );
}
