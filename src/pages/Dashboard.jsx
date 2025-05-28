
import React, { useState, useEffect } from "react";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Server, 
  Layers, 
  Container as ContainerIcon,
  AlertTriangle,
  CheckCircle,
  PlayCircle,
  XCircle,
  RefreshCw,
  Plus,
  Clock,
  StopCircle
} from "lucide-react";

export default function Dashboard() {
  const [vms, setVms] = useState([]);
  const [projects, setProjects] = useState([]);
  const [containers, setContainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    vms: { total: 0, online: 0, offline: 0, maintenance: 0 },
    projects: { total: 0, running: 0, stopped: 0, error: 0, partial: 0 },
    containers: { total: 0, running: 0, stopped: 0, error: 0, restarting: 0 }
  });
  const [recentActivity, setRecentActivity] = useState([ // This can remain static or be fetched if you implement activity logging
    { action: "Container started", target: "web-server", project: "E-commerce API", time: "5 minutes ago" },
    { action: "Project deployed", target: "Analytics Pipeline", project: "Analytics Pipeline", time: "1 hour ago" },
  ]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [vmData, projectData, containerData] = await Promise.all([
        api.getVMs(),
        api.getProjects(),
        api.getContainers()
      ]);
      
      setVms(vmData);
      setProjects(projectData);
      setContainers(containerData); // Assuming API returns containers with their current status
      
      // Calculate stats
      const vmStats = {
        total: vmData.length,
        online: vmData.filter(vm => vm.status === "online").length,
        offline: vmData.filter(vm => vm.status === "offline").length,
        maintenance: vmData.filter(vm => vm.status === "maintenance").length,
      };
      
      const projectStats = {
        total: projectData.length,
        running: projectData.filter(p => p.status === "running").length,
        stopped: projectData.filter(p => p.status === "stopped").length,
        error: projectData.filter(p => p.status === "error").length,
        partial: projectData.filter(p => p.status === "partial").length,
      };
      
      const containerStats = {
        total: containerData.length,
        running: containerData.filter(c => c.status === "running" || c.status === "up").length, // Consider 'up' as running too
        stopped: containerData.filter(c => c.status === "stopped" || c.status === "exited").length,
        error: containerData.filter(c => c.status === "error" || c.status === "dead").length,
        restarting: containerData.filter(c => c.status === "restarting").length,
      };
      
      setStats({ vms: vmStats, projects: projectStats, containers: containerStats });

    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getStatusColor = (status) => {
    const statusColors = {
      online: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-300 dark:border-green-700",
      offline: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-700",
      maintenance: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-700",
      running: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-300 dark:border-green-700",
      up: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-300 dark:border-green-700",
      stopped: "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600",
      exited: "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600",
      partial: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-700",
      error: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-700",
      dead: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-700",
      restarting: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700"
    };
    return statusColors[status?.toLowerCase()] || "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600";
  };

  const getStatusIcon = (status) => {
    const icons = {
      running: <CheckCircle className="h-4 w-4" />,
      up: <CheckCircle className="h-4 w-4" />,
      online: <CheckCircle className="h-4 w-4" />,
      stopped: <XCircle className="h-4 w-4" />,
      exited: <XCircle className="h-4 w-4" />,
      offline: <XCircle className="h-4 w-4" />,
      error: <AlertTriangle className="h-4 w-4" />,
      dead: <AlertTriangle className="h-4 w-4" />,
      partial: <AlertTriangle className="h-4 w-4" />,
      restarting: <RefreshCw className="h-4 w-4 animate-spin" />,
      maintenance: <RefreshCw className="h-4 w-4" /> // Consider a different icon for maintenance if needed
    };
    return icons[status?.toLowerCase()] || <CheckCircle className="h-4 w-4" />; // Default to CheckCircle
  };

  const handleProjectAction = async (projectId, action) => {
    // Indicate loading for the specific action, perhaps on the project item itself
    // For simplicity, global loading is already handled by fetchData
    // This can be enhanced by setting a loading state for the specific project:
    // setProjects(prev => prev.map(p => p.id === projectId ? {...p, isProcessing: true} : p));
    try {
        if (action === 'deploy') {
            await api.deployProject(projectId);
        } else if (action === 'stop') {
            await api.stopProject(projectId);
        }
        await fetchData(); // Refresh all data after action
    } catch (err) {
        console.error(`Error ${action} project ${projectId}:`, err);
        setError(err.message || `Failed to ${action} project.`);
        // Optionally, refresh data even on error to get latest (possibly error) state
        await fetchData();
    } finally {
        // Reset processing state for the specific project if implemented
        // setProjects(prev => prev.map(p => p.id === projectId ? {...p, isProcessing: false} : p));
    }
  };


  return (
    <div className="space-y-6">
       {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {loading && !vms.length ? ( // Show skeleton only on initial full load
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-10 w-20 mb-2" />
                <div className="flex gap-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center">
                <Server className="h-4 w-4 mr-1" /> VIRTUAL MACHINES
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-2">{stats.vms.total}</div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className={getStatusColor('online')}>
                  {stats.vms.online} Online
                </Badge>
                <Badge variant="outline" className={getStatusColor('offline')}>
                  {stats.vms.offline} Offline
                </Badge>
                 {stats.vms.maintenance > 0 && (
                  <Badge variant="outline" className={getStatusColor('maintenance')}>
                    {stats.vms.maintenance} Maintenance
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center">
                <Layers className="h-4 w-4 mr-1" /> DOCKER PROJECTS
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-2">{stats.projects.total}</div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className={getStatusColor('running')}>
                  {stats.projects.running} Running
                </Badge>
                <Badge variant="outline" className={getStatusColor('stopped')}>
                  {stats.projects.stopped} Stopped
                </Badge>
                {stats.projects.error > 0 && (
                  <Badge variant="outline" className={getStatusColor('error')}>
                    {stats.projects.error} Error
                  </Badge>
                )}
                {stats.projects.partial > 0 && (
                  <Badge variant="outline" className={getStatusColor('partial')}>
                    {stats.projects.partial} Partial
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500 dark:text-gray-400 flex items-center">
                <ContainerIcon className="h-4 w-4 mr-1" /> CONTAINERS
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-2">{stats.containers.total}</div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className={getStatusColor('running')}>
                  {stats.containers.running} Running
                </Badge>
                <Badge variant="outline" className={getStatusColor('stopped')}>
                  {stats.containers.stopped} Stopped
                </Badge>
                {stats.containers.error > 0 && (
                  <Badge variant="outline" className={getStatusColor('error')}>
                    {stats.containers.error} Error
                  </Badge>
                )}
                {stats.containers.restarting > 0 && (
                  <Badge variant="outline" className={getStatusColor('restarting')}>
                    {stats.containers.restarting} Restarting
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {vms.length === 0 && projects.length === 0 && !loading && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            You haven't added any virtual machines or Docker projects yet. 
            <Link to={createPageUrl("VirtualMachines")} className="ml-1 font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Get started by adding a virtual machine
            </Link>.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Tabs defaultValue="projects">
            <div className="flex justify-between items-center mb-4">
              <TabsList>
                <TabsTrigger value="projects">Recent Projects</TabsTrigger>
                <TabsTrigger value="vms">Virtual Machines</TabsTrigger>
                <TabsTrigger value="containers">Containers</TabsTrigger>
              </TabsList>
              <div className="hidden sm:block">
                <Link to={createPageUrl("Projects")}>
                  <Button variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-1" /> Add Project
                  </Button>
                </Link>
              </div>
            </div>
            
            <TabsContent value="projects" className="mt-0">
              <Card>
                <CardContent className="p-0">
                  {loading && !projects.length ? (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex justify-between items-center p-4">
                          <div>
                            <Skeleton className="h-4 w-32 mb-2" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                          <Skeleton className="h-6 w-20" />
                        </div>
                      ))}
                    </div>
                  ) : projects.length > 0 ? (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {projects.slice(0, 5).map((project) => (
                        <div key={project.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-4 hover:bg-gray-50 dark:hover:bg-slate-800">
                          <div>
                            <h3 className="font-medium">{project.name}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {project.vm_name || 'Unknown VM'}
                            </p>
                          </div>
                          <div className="flex items-center mt-2 sm:mt-0">
                            <Badge 
                              variant="outline" 
                              className={`${getStatusColor(project.status)} flex items-center gap-1`}
                            >
                              {getStatusIcon(project.status)}
                              {project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1) : 'N/A'}
                            </Badge>
                            <div className="ml-2 flex space-x-1">
                               {project.status === 'running' ? (
                                <Button size="icon" variant="ghost" onClick={() => handleProjectAction(project.id, 'stop')} title="Stop Project">
                                  <StopCircle className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                </Button>
                               ) : (
                                <Button size="icon" variant="ghost" onClick={() => handleProjectAction(project.id, 'deploy')} title="Deploy Project">
                                  <PlayCircle className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                </Button>
                               )}
                              <Link to={`${createPageUrl("Projects")}?project_id=${project.id}`}> {/* Changed to query param for filtering/focus */}
                                <Button size="icon" variant="ghost" title="View Project Details">
                                  <Layers className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center">
                      <Layers className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-200">No projects</h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Get started by creating a new Docker Compose project.</p>
                      <div className="mt-6">
                        <Link to={createPageUrl("Projects")}>
                          <Button>
                            <Plus className="h-4 w-4 mr-2" /> New Project
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="vms" className="mt-0">
              <Card>
                <CardContent className="p-0">
                  {loading && !vms.length ? (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex justify-between items-center p-4">
                          <div>
                            <Skeleton className="h-4 w-32 mb-2" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                          <Skeleton className="h-6 w-20" />
                        </div>
                      ))}
                    </div>
                  ) : vms.length > 0 ? (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {vms.map((vm) => (
                        <div key={vm.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-4 hover:bg-gray-50 dark:hover:bg-slate-800">
                          <div>
                            <h3 className="font-medium">{vm.name}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {vm.host} - {vm.os || 'Unknown OS'}
                            </p>
                          </div>
                          <div className="flex items-center mt-2 sm:mt-0">
                            <Badge 
                              variant="outline" 
                              className={`${getStatusColor(vm.status)} flex items-center gap-1`}
                            >
                              {getStatusIcon(vm.status)}
                              {vm.status ? vm.status.charAt(0).toUpperCase() + vm.status.slice(1) : 'N/A'}
                            </Badge>
                            <Link to={`${createPageUrl("VirtualMachines")}?vm_id=${vm.id}`} className="ml-2">  {/* Changed to query param for filtering/focus */}
                              <Button size="icon" variant="ghost" title="View VM Details">
                                <Server className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                              </Button>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center">
                      <Server className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-200">No virtual machines</h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Add a virtual machine to start managing Docker Compose deployments.</p>
                      <div className="mt-6">
                        <Link to={createPageUrl("VirtualMachines")}>
                          <Button>
                            <Plus className="h-4 w-4 mr-2" /> Add VM
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="containers" className="mt-0">
              <Card>
                <CardContent className="p-0">
                  {loading && !containers.length ? (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex justify-between items-center p-4">
                          <div>
                            <Skeleton className="h-4 w-32 mb-2" />
                            <Skeleton className="h-3 w-48" />
                          </div>
                          <Skeleton className="h-6 w-20" />
                        </div>
                      ))}
                    </div>
                  ) : containers.length > 0 ? (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {containers.slice(0, 5).map((container) => {
                        return (
                          <div key={container.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-4 hover:bg-gray-50 dark:hover:bg-slate-800">
                            <div>
                              <h3 className="font-medium">{container.name}</h3>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                {container.project_name || 'Unknown project'} • {container.image}
                              </p>
                            </div>
                            <div className="flex items-center mt-2 sm:mt-0">
                              <Badge 
                                variant="outline" 
                                className={`${getStatusColor(container.status)} flex items-center gap-1`}
                              >
                                {getStatusIcon(container.status)}
                                {container.status ? container.status.charAt(0).toUpperCase() + container.status.slice(1) : 'N/A'}
                              </Badge>
                              <Link to={`${createPageUrl("Containers")}?container_id=${container.id}&project_id=${container.docker_project_id}`} className="ml-2"> {/* Pass project_id for context */}
                                <Button size="icon" variant="ghost" title="View Container Details">
                                  <ContainerIcon className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-6 text-center">
                      <ContainerIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
                      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-200">No containers</h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Start a project to see its containers here.</p>
                      <div className="mt-6">
                        <Link to={createPageUrl("Projects")}>
                          <Button>
                            <Plus className="h-4 w-4 mr-2" /> New Project
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* App Catalog Shortcut Card */}
        <div>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-500" />
                App Catalog
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-gray-600 dark:text-gray-300">Browse and deploy from the full Bitnami App Catalog.</p>
              <Link to="/catalog">
                <Button variant="default">
                  <Layers className="h-4 w-4 mr-2" />
                  Open App Catalog
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {recentActivity.length === 0 ? (
                 <p className="p-4 text-sm text-gray-500 dark:text-gray-400">No recent activity logged.</p>
              ) : (
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="flex items-start p-4">
                      <div className="flex-shrink-0">
                        <Clock className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-200">
                          {activity.action}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          <span className="font-medium">{activity.target}</span>
                          {activity.project !== activity.target ? ` in ${activity.project}` : ''}
                        </p>
                        <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
                          {activity.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
