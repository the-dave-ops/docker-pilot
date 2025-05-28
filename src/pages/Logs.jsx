import React, { useState, useEffect, useRef } from "react";
import * as api from "@/components/services/api";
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
  FileDown,
  ChevronsDown,
  Container as ContainerIconLucide,
  XCircle,
  AlertTriangle,
  RefreshCw as RefreshCwIcon
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLocation } from "react-router-dom";

export default function LogsPage() {
  const [allContainers, setAllContainers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("all");
  const [selectedContainerId, setSelectedContainerId] = useState("");
  const [loadingContainers, setLoadingContainers] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logs, setLogs] = useState("");
  const [filteredLogs, setFilteredLogs] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [refreshIntervalId, setRefreshIntervalId] = useState(null);
  const [isRefreshingManually, setIsRefreshingManually] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const logsEndRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const projectIdFromUrl = params.get('project_id');
    const containerIdFromUrl = params.get('container_id');

    if (projectIdFromUrl) setSelectedProjectId(projectIdFromUrl);
    if (containerIdFromUrl) setSelectedContainerId(containerIdFromUrl);
    
    loadInitialDropdownData(projectIdFromUrl, containerIdFromUrl);

    return () => {
      if (refreshIntervalId) clearInterval(refreshIntervalId);
    };
  }, []);

  useEffect(() => {
    if (selectedContainerId) {
      fetchContainerLogs(selectedContainerId);
    } else {
      setLogs("Please select a container to view its logs.");
    }
  }, [selectedContainerId]);

  useEffect(() => {
    if (autoRefresh && selectedContainerId) {
      const interval = setInterval(() => {
        if (!isRefreshingManually && !loadingLogs) {
          fetchContainerLogs(selectedContainerId, true);
        }
      }, 5000);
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
        api.getContainers(initialProjectId === "all" ? null : initialProjectId)
      ]);
      setProjects(projectData);
      setAllContainers(containerData);
      setLoadingContainers(false);
    } catch (err) {
      console.error("Error loading initial data:", err);
      setError(`Failed to load container data: ${err.message}`);
      setLoadingContainers(false);
    }
  };

  const handleProjectFilterChange = (projectId) => {
    setSelectedProjectId(projectId);
    setSelectedContainerId("");
    setLogs("");
    
    if (projectId === "all") {
      loadInitialDropdownData("all", null);
    } else {
      loadInitialDropdownData(projectId, null);
    }
  };

  // Function to parse and color code log lines
  const colorizeLogs = (content) => {
    if (!content) return [];
    
    return String(content).split('\n').map((line, i) => {
      if (!line.trim()) return <div key={i} className="h-4"></div>;
      
      // Error patterns (red)
      if (line.match(/error|exception|failed|failure|fatal|critical|severe|uncaught|unhandled|denied|rejected|timeout|not found|missing|not available|unavailable|unauthorized|forbidden|refused|crash|shutdown|abort|terminate|panic|stack trace|traceback|segfault|oom|out of memory|disk full|no space|eacces|eexist|enoent|eperm|econnrefused|eaddrinuse|eaddrinuse|econnreset|ehostunreach|enetunreach|etimedout|eagain|eintr|eio|enomem|enospc|enotempty|enotsup|enotdir|eisdir|einval|erange|emfile|enfile|enodata|enoprotoopt|enotconn|enotsock|enotty|enxio|eopnotsupp|epipe|espipe|esrch|estale|etoomanyrefs|ewouldblock|exdev|ealready|e2big|edeadlk|edeadlock|edom|efault|efbig/gi)) {
        return <div key={i} className="text-red-400 font-mono text-sm">{line}</div>;
      }
      // Warning patterns (yellow)
      else if (line.match(/warn|warning|deprecated|deprecation|depreciated|depreciation|experimental|experiment|beta|alpha|preview|todo|fixme|xxx|hack|kludge|temporary|temp|workaround|performance|slow|bottleneck|optimize|optimization|inefficient|inefficiency|memory leak|leak|leaking|leaked|leaks|high cpu|high memory|high usage|high load|high latency/gi)) {
        return <div key={i} className="text-yellow-400 font-mono text-sm">{line}</div>;
      }
      // Success/Info patterns (green/blue)
      else if (line.match(/success|successful|completed|done|finished|ready|listening|started|connected|accepted|ok|200|201|202|204|2[0-9]{2}/)) {
        return <div key={i} className="text-green-400 font-mono text-sm">{line}</div>;
      }
      // HTTP/URL patterns (blue)
      else if (line.match(/http|https|www\.|\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b|:\d{2,5}|GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS|TRACE|CONNECT/)) {
        return <div key={i} className="text-blue-400 font-mono text-sm">{line}</div>;
      }
      // Default (light gray)
      return <div key={i} className="text-gray-300 font-mono text-sm">{line}</div>;
    });
  };

  const filterLogs = (logContent, term) => {
    try {
      // Ensure logContent is a string
      const content = String(logContent || '');
      if (!term || !term.trim()) return content;
      
      const lines = content.split('\n');
      const filtered = lines.filter(line => 
        String(line || '').toLowerCase().includes(term.toLowerCase())
      );
      return filtered.join('\n');
    } catch (error) {
      console.error('Error filtering logs:', error);
      return String(logContent || '');
    }
  };

  const fetchContainerLogs = async (containerId, silent = false) => {
    if (!containerId) return;
    
    if (!silent) setLoadingLogs(true);
    
    try {
      const response = await api.getContainerLogs(containerId);
      // Handle both direct string responses and { success, logs } objects
      const logData = typeof response === 'string' ? response : (response?.logs || '');
      setLogs(logData);
      setFilteredLogs(filterLogs(logData, searchTerm));
      setError("");
      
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
  };

  const copyToClipboard = async () => {
    const logsStr = String(logs || '');
    if (logsStr && !logsStr.startsWith("Loading") && !logsStr.startsWith("Please select")) {
      await navigator.clipboard.writeText(logsStr);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadLogs = () => {
    const logsStr = String(logs || '');
    if (logsStr && !logsStr.startsWith("Loading") && !logsStr.startsWith("Please select")) {
      const blob = new Blob([logsStr], { type: "text/plain" });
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
    setTimeout(() => {
      logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'stopped':
      case 'exited': return <XCircle className="h-4 w-4 text-gray-500" />;
      case 'restarting': return <RefreshCwIcon className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'error':
      case 'dead': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default: return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const currentContainer = allContainers.find(c => c.id === selectedContainerId);
  const currentProject = currentContainer ? projects.find(p => p.id === currentContainer.docker_project_id) : null;

  return (
    <div className="container mx-auto p-4 h-full flex flex-col">
      <h1 className="text-2xl font-bold mb-6">Container Logs</h1>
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

        {loadingContainers ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : allContainers.length === 0 ? (
          <div className="text-center py-12">
            <Terminal className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">No containers found</h3>
            <p className="mt-1 text-gray-500 dark:text-gray-400">
              {selectedProjectId === "all"
                ? "No containers are currently running in any project."
                : "No containers are currently running in this project."}
            </p>
          </div>
        ) : (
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
            
            <Tabs defaultValue="logs">
              <div className="p-4 border-b">
                <TabsList><TabsTrigger value="logs">Logs</TabsTrigger></TabsList>
              </div>
              <TabsContent value="logs" className="m-0">
                <CardContent className="p-0">
                  <div className="relative flex-1 flex flex-col min-h-0">
                    {/* Search Box */}
                    <div className="p-3 border-b bg-gray-50 dark:bg-gray-800 flex-shrink-0">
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
                    <div className="relative h-[500px] overflow-y-auto bg-black p-4 rounded-b-md font-mono text-sm whitespace-pre-wrap overflow-x-auto">
                      {loadingLogs ? (
                        <div className="flex items-center justify-center h-full">
                          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                        </div>
                      ) : filteredLogs ? (
                        <div className="whitespace-pre-wrap break-all">
                          {colorizeLogs(filteredLogs)}
                        </div>
                      ) : (
                        <div className="text-gray-500">No logs available</div>
                      )}
                      <div ref={logsEndRef} />
                    </div>
                  </div>
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>
        )}
      </div>
    </div>
  );
}
