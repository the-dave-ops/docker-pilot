

import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
// No User entity from Base44 needed directly here for auth, using api service
import * as api from "@/components/services/api"; // Import API service
import { 
  Container, 
  MonitorPlay, 
  Server, 
  Layers, 
  FileCode, 
  Terminal, 
  Settings,
  Menu,
  X,
  LogOut,
  Moon,
  Sun
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Layout({ children, currentPageName }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const initializeAuthAndTheme = async () => {
      try {
        const userFromApi = await api.getCurrentUser(); // API service
        if (userFromApi) {
          setCurrentUser(userFromApi); // userFromApi should now include role and subscriptionStatus
        } else {
          if (location.pathname !== createPageUrl("Home")) {
            navigate(createPageUrl("Home"));
          }
        }
      } catch (error) {
        console.error("Failed to get current user:", error);
        if (location.pathname !== createPageUrl("Home")) {
          navigate(createPageUrl("Home"));
        }
      }
      
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      } else {
        setDarkMode(false); // Ensure it's explicitly false if not dark
        document.documentElement.classList.remove('dark');
      }
    };

    initializeAuthAndTheme();
  }, [navigate, location.pathname]);

  const toggleDarkMode = () => {
    const newTheme = !darkMode;
    setDarkMode(newTheme);
    if (newTheme) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    // If user preferences for theme are stored in backend, update them here
    // if (currentUser) { api.updateUserPreferences(currentUser.id, { theme: newTheme ? 'dark' : 'light' }); }
  };

  const handleLogout = async () => {
    try {
      await api.logout(); // Use API service
    } catch (error) {
      console.error("Logout API call failed:", error);
      // Proceed with local cleanup even if API fails
    } finally {
      setCurrentUser(null);
      // Using window.location.href ensures a full page reload which can help clear state
      // and re-evaluate auth on the Home page.
      window.location.href = createPageUrl("Home");
    }
  };
  
  if (!currentUser && location.pathname !== createPageUrl("Home")) {
    if (localStorage.getItem('authToken')) {
      // Still waiting for user data perhaps, or bad token state.
      return <div className="flex justify-center items-center h-screen">Loading user...</div>;
    } else {
      return null; 
    }
  }

  if (location.pathname === createPageUrl("Home") && !currentUser) {
      return <div className={`h-screen overflow-hidden ${darkMode ? 'dark' : ''}`}>{children}</div>;
  }

  // If still no currentUser after checks and not on Home, something is wrong, show loader or redirect.
  // This case should ideally be covered by the initial checks.
  if (!currentUser && location.pathname !== createPageUrl("Home")) {
    console.warn("Layout: No current user and not on Home page. This might indicate an issue.");
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 dark:bg-slate-900 p-4">
            <p className="mb-4">Authenticating or an issue occurred...</p>
            <Link to={createPageUrl("Home")}>
                <Button>Go to Login</Button>
            </Link>
        </div>
    );
  }


  const menuItems = [
    {
      name: 'App Catalog',
      path: '/catalog',
      icon: <Layers className="w-5 h-5" />,
    },
    {
      name: "Dashboard",
      icon: <MonitorPlay className="w-5 h-5" />,
      path: createPageUrl("Dashboard")
    },
    {
      name: "Virtual Machines",
      icon: <Server className="w-5 h-5" />,
      path: createPageUrl("VirtualMachines")
    },
    {
      name: "Projects",
      icon: <Layers className="w-5 h-5" />,
      path: createPageUrl("Projects")
    },
    {
      name: "Containers",
      icon: <Container className="w-5 h-5" />,
      path: createPageUrl("Containers")
    },
    {
      name: "Editor",
      icon: <FileCode className="w-5 h-5" />,
      path: createPageUrl("Editor")
    },
    {
      name: "Logs",
      icon: <Terminal className="w-5 h-5" />,
      path: createPageUrl("Logs")
    },
    {
      name: "Settings",
      icon: <Settings className="w-5 h-5" />,
      path: createPageUrl("Settings")
    }
  ];

  const isActive = (pageName) => {
    return currentPageName === pageName;
  };

  return (
    <div className={`h-screen flex overflow-hidden ${darkMode ? 'dark' : ''}`}>
      <style jsx global>{`
        :root {
          --background: 0 0% 100%;
          --foreground: 222.2 84% 4.9%;
          --card: 0 0% 100%;
          --card-foreground: 222.2 84% 4.9%;
          --popover: 0 0% 100%;
          --popover-foreground: 222.2 84% 4.9%;
          --primary: 221.2 83.2% 53.3%;
          --primary-foreground: 210 40% 98%;
          --secondary: 210 40% 96.1%;
          --secondary-foreground: 222.2 47.4% 11.2%;
          --muted: 210 40% 96.1%;
          --muted-foreground: 215.4 16.3% 46.9%;
          --accent: 210 40% 96.1%;
          --accent-foreground: 222.2 47.4% 11.2%;
          --destructive: 0 84.2% 60.2%;
          --destructive-foreground: 210 40% 98%;
          --border: 214.3 31.8% 91.4%;
          --input: 214.3 31.8% 91.4%;
          --ring: 221.2 83.2% 53.3%;
          --radius: 0.5rem;
        }

        .dark {
          --background: 222.2 84% 4.9%;
          --foreground: 210 40% 98%;
          --card: 222.2 84% 4.9%;
          --card-foreground: 210 40% 98%;
          --popover: 222.2 84% 4.9%;
          --popover-foreground: 210 40% 98%;
          --primary: 217.2 91.2% 59.8%;
          --primary-foreground: 222.2 47.4% 11.2%;
          --secondary: 217.2 32.6% 17.5%;
          --secondary-foreground: 210 40% 98%;
          --muted: 217.2 32.6% 17.5%;
          --muted-foreground: 215 20.2% 65.1%;
          --accent: 217.2 32.6% 17.5%;
          --accent-foreground: 210 40% 98%;
          --destructive: 0 62.8% 30.6%;
          --destructive-foreground: 210 40% 98%;
          --border: 217.2 32.6% 17.5%;
          --input: 217.2 32.6% 17.5%;
          --ring: 224.3 76.3% 48%;
        }
        
        .dark body {
          background-color: hsl(222.2 84% 4.9%);
          color: hsl(210 40% 98%);
        }
      `}</style>

      {/* Sidebar - Desktop */}
      <div className={cn(
        "hidden md:flex md:flex-shrink-0",
        darkMode ? "bg-gray-900" : "bg-white" // Base44 uses bg-slate-800 for dark sidebar
      )}>
        <div className="flex flex-col w-64">
          <div className="flex flex-col flex-grow pt-5 overflow-y-auto border-r border-gray-200 dark:border-gray-700">
            <div className="flex items-center flex-shrink-0 px-4 mb-5">
              <Container className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              <h1 className="ml-2 text-xl font-bold text-gray-900 dark:text-white">DockerPilot</h1>
            </div>
            <div className="flex flex-col flex-grow">
              <nav className="flex-1 px-2 space-y-1">
                {menuItems.map((item) => (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={cn(
                      "group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors",
                      isActive(item.name)
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                    )}
                  >
                    {React.cloneElement(item.icon, {
                      className: cn(
                        "mr-3 flex-shrink-0 h-5 w-5",
                        isActive(item.name) 
                          ? "text-blue-500 dark:text-blue-400" 
                          : "text-gray-400 group-hover:text-gray-500 dark:text-gray-400 dark:group-hover:text-gray-300"
                      )
                    })}
                    {item.name}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="flex-shrink-0 p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`w-8 h-8 rounded-full ${currentUser?.role === 'admin' ? 'bg-red-500' : 'bg-blue-500'} flex items-center justify-center text-white font-semibold`}>
                    {currentUser?.fullName?.charAt(0)?.toUpperCase() || currentUser?.email?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {currentUser?.fullName || currentUser?.email || 'User'}
                    </p>
                    {currentUser?.email && (
                       <p className="text-xs font-medium text-gray-500 dark:text-gray-400 truncate max-w-[120px]">
                         {currentUser.email}
                         {currentUser.role === 'admin' && <span className="text-red-400 ml-1">(Admin)</span>}
                         {currentUser.subscriptionStatus === 'paying' && currentUser.role !== 'admin' && <span className="text-green-400 ml-1">(Pro)</span>}
                       </p>
                    )}
                  </div>
                </div>
                <div className="flex">
                  <Button variant="ghost" size="icon" onClick={toggleDarkMode} title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                    {darkMode ? (
                      <Sun className="h-5 w-5 text-gray-300" />
                    ) : (
                      <Moon className="h-5 w-5 text-gray-500" />
                    )}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
                    <LogOut className="h-5 w-5 text-gray-500 dark:text-gray-400" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-30 md:hidden bg-gray-600 bg-opacity-75" // Ensure z-index is less than mobile sidebar
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <div 
        className={cn(
          "fixed inset-y-0 left-0 flex flex-col z-40 w-72 transition-transform duration-300 ease-in-out md:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          darkMode ? "bg-gray-900" : "bg-slate-800" // Slight adjustment for mobile dark
        )}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <Container className="w-7 h-7 text-blue-600 dark:text-blue-400" />
            <h1 className="ml-2 text-lg font-semibold text-gray-900 dark:text-white">DockerPilot</h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-6 w-6 text-gray-500 dark:text-gray-400" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <nav className="px-2 pt-4 space-y-1">
            {menuItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "group flex items-center px-2 py-2 text-base font-medium rounded-md transition-colors",
                  isActive(item.name)
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                )}
                onClick={() => setSidebarOpen(false)}
              >
                {React.cloneElement(item.icon, {
                  className: cn(
                    "mr-4 flex-shrink-0 h-6 w-6",
                    isActive(item.name) 
                      ? "text-blue-500 dark:text-blue-400" 
                      : "text-gray-400 group-hover:text-gray-500 dark:text-gray-400 dark:group-hover:text-gray-300"
                  )
                })}
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex-shrink-0 p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center">
               <div className={`w-8 h-8 rounded-full ${currentUser?.role === 'admin' ? 'bg-red-500' : 'bg-blue-500'} flex items-center justify-center text-white font-semibold`}>
                {currentUser?.fullName?.charAt(0)?.toUpperCase() || currentUser?.email?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {currentUser?.fullName || currentUser?.email || 'User'}
                </p>
                {currentUser?.email && (
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 truncate max-w-[120px]">
                    {currentUser.email}
                    {currentUser.role === 'admin' && <span className="text-red-400 ml-1">(Admin)</span>}
                    {currentUser.subscriptionStatus === 'paying' && currentUser.role !== 'admin' && <span className="text-green-400 ml-1">(Pro)</span>}
                  </p>
                )}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={toggleDarkMode} title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                {darkMode ? (
                  <Sun className="h-5 w-5 text-gray-300" />
                ) : (
                  <Moon className="h-5 w-5 text-gray-500" />
                )}
            </Button>
          </div>
           <Button 
            variant="outline" 
            className="w-full" 
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" /> Logout
          </Button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col flex-1 w-0 overflow-hidden bg-gray-100 dark:bg-slate-900"> {/* Adjusted main bg */}
        {/* Mobile header */}
        <div className="md:hidden pl-1 pt-1 sm:pl-3 sm:pt-3 flex items-center shadow-sm h-14 bg-white dark:bg-gray-900 dark:md:bg-slate-800">
          <Button
            variant="ghost" 
            size="icon" 
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 dark:text-gray-400"
          >
            <Menu className="h-6 w-6" />
          </Button>
          <h1 className="ml-2 text-xl font-semibold text-gray-900 dark:text-gray-100">{currentPageName || "DockerPilot"}</h1>
        </div>
        <main className="flex-1 relative overflow-y-auto focus:outline-none">
          <div className="py-6">
            <div className="hidden md:flex px-4 sm:px-6 md:px-8 items-center justify-between">
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{currentPageName || "Page"}</h1>
              {/* Optional: Add breadcrumbs or quick actions here for desktop */}
            </div>
            <div className="px-4 sm:px-6 md:px-8 mt-4 md:mt-2"> {/* Reduced top margin for desktop content */}
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

