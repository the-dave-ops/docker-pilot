
import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Terminal, Server, Layers, Container as ContainerIcon, FileCode, LayoutDashboard, ArrowRight, LogIn, AlertTriangle } from "lucide-react";

export default function HomePage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("adminpassword");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);


  useEffect(() => {
    const checkAuth = async () => {
        const token = localStorage.getItem('authToken');
        // Try to get user data if token exists, to confirm authentication
        if (token) {
          try {
            const user = await api.getCurrentUser(); // Use API service to check
            if (user) {
              setIsAuthenticated(true);
              setCurrentUser(user);
            } else {
              // Token might be invalid or expired
              localStorage.removeItem('authToken');
              localStorage.removeItem('user');
              setIsAuthenticated(false);
              setCurrentUser(null);
            }
          } catch (err) {
            console.error("Auth check failed:", err);
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
            setIsAuthenticated(false);
            setCurrentUser(null);
          }
        }
    };
    checkAuth();
  }, []);


  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await api.login(email, password);
      
      // Make sure we have a token and user in the response
      if (response && response.token && response.user) {
        // Explicitly set the token and user in localStorage
        localStorage.setItem('authToken', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        setIsAuthenticated(true);
        setCurrentUser(response.user);
        
        // Use window.location.href for full redirect after login
        window.location.href = createPageUrl("Dashboard");
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Login failed. Please check your credentials.");
      localStorage.removeItem('authToken'); // Ensure cleanup on failed login
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated && currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
        <div className="container px-4 md:px-6 py-12 md:py-24 mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h1 className="text-4xl md:text-6xl font-bold mb-4 text-gray-900 dark:text-white">
              Docker Compose
              <span className="text-blue-600 dark:text-blue-400"> Manager</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8">
              You are logged in. Monitor and manage your Docker Compose deployments.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to={createPageUrl("Dashboard")}>
                <Button size="lg" className="gap-2">
                  <LayoutDashboard className="w-5 h-5" />
                  Go to Dashboard
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            <Card className="flex flex-col h-full">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400 flex items-center justify-center mb-4">
                  <Server className="w-6 h-6" />
                </div>
                <CardTitle>Manage VMs</CardTitle>
                <CardDescription>
                  Connect and manage your virtual machines in one place.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-gray-500 dark:text-gray-400">
                  Add, edit, and monitor the status of all your virtual machines hosting Docker services.
                </p>
              </CardContent>
              <CardFooter>
                <Link to={createPageUrl("VirtualMachines")} className="w-full">
                  <Button variant="outline" className="w-full justify-between">
                    Go to VMs
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="flex flex-col h-full">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-400 flex items-center justify-center mb-4">
                  <Layers className="w-6 h-6" />
                </div>
                <CardTitle>Docker Projects</CardTitle>
                <CardDescription>
                  Organize and run your Docker Compose projects.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-gray-500 dark:text-gray-400">
                  Create, edit, start, and stop Docker Compose projects with a simple and intuitive interface.
                </p>
              </CardContent>
              <CardFooter>
                <Link to={createPageUrl("Projects")} className="w-full">
                  <Button variant="outline" className="w-full justify-between">
                    Manage Projects
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="flex flex-col h-full">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-900 dark:text-purple-400 flex items-center justify-center mb-4">
                  <ContainerIcon className="w-6 h-6" />
                </div>
                <CardTitle>Container Controls</CardTitle>
                <CardDescription>
                  Monitor and control individual containers.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-gray-500 dark:text-gray-400">
                  View container status, start/stop containers, and access detailed logs and performance metrics.
                </p>
              </CardContent>
              <CardFooter>
                <Link to={createPageUrl("Containers")} className="w-full">
                  <Button variant="outline" className="w-full justify-between">
                    View Containers
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="flex flex-col h-full">
              <CardHeader>
                <CardTitle>Edit Docker Compose Files</CardTitle>
                <CardDescription>
                  Built-in editor for Docker Compose configuration
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  Our built-in editor allows you to modify your Docker Compose files directly from the web interface, with syntax highlighting and error checking.
                </p>
                <div className="bg-slate-900 text-slate-50 rounded-md p-4 text-sm font-mono">
                  <pre>{`version: '3.8'
services:
  web:
    image: nginx:latest
    ports:
      - "80:80"
  db:
    image: postgres:14
    environment:
      - POSTGRES_PASSWORD=secret`}</pre>
                </div>
              </CardContent>
              <CardFooter>
                <Link to={createPageUrl("Editor")} className="w-full">
                  <Button variant="outline" className="w-full justify-between">
                    <div className="flex items-center">
                      <FileCode className="w-5 h-5 mr-2" />
                      Open Editor
                    </div>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>

            <Card className="flex flex-col h-full">
              <CardHeader>
                <CardTitle>Monitor Container Logs</CardTitle>
                <CardDescription>
                  Real-time log monitoring for all containers
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  View and search container logs in real-time. Set up auto-refresh to keep an eye on the latest logs as they come in.
                </p>
                <div className="bg-slate-900 text-green-400 rounded-md p-4 text-sm font-mono h-40 overflow-y-auto">
                  <pre>{`2023-05-10T12:34:56.789Z INFO  Starting up container...
2023-05-10T12:34:57.123Z INFO  Connected to database
2023-05-10T12:34:57.456Z INFO  Listening on port 3000
2023-05-10T12:35:01.234Z INFO  Received request GET /api/users
2023-05-10T12:35:01.345Z INFO  Request processed successfully
2023-05-10T12:35:03.456Z WARN  High memory usage detected: 85%
2023-05-10T12:35:05.678Z INFO  Optimizing connection pool`}</pre>
                </div>
              </CardContent>
              <CardFooter>
                <Link to={createPageUrl("Logs")} className="w-full">
                  <Button variant="outline" className="w-full justify-between">
                    <div className="flex items-center">
                      <Terminal className="w-5 h-5 mr-2" />
                      View Logs
                    </div>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
            <LogIn className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            DockerPilot Login
          </CardTitle>
          <CardDescription className="text-center">
            Access your Docker Compose management panel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-100 dark:bg-red-900 border border-red-300 dark:border-red-700 rounded-md text-red-700 dark:text-red-200 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5"/>
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>
         <CardFooter className="text-xs text-center text-gray-500">
            <p>Demo credentials: admin@example.com / adminpassword</p>
        </CardFooter>
      </Card>
    </div>
  );
}
