

import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
// Helper function to create page URLs with consistent formatting
const createPageUrl = (pageName) => {
  if (!pageName) return '/';
  // Convert camelCase to kebab-case and lowercase
  const path = pageName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  return `/${path}`;
};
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
  const [theme, setTheme] = useState('light'); // 'light', 'dark', or 'ocean'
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
      
      // Remove any existing theme classes first
      document.documentElement.classList.remove('dark', 'ocean');
      
      // Get saved theme or default to light
      const savedTheme = localStorage.getItem('theme') || 'light';
      setTheme(savedTheme);
      
      // Apply the theme class if it's not light (light is default, no class needed)
      if (savedTheme !== 'light') {
        document.documentElement.classList.add(savedTheme);
      }
    };

    initializeAuthAndTheme();
  }, [navigate, location.pathname]);

  const toggleTheme = () => {
    // Determine the next theme in the cycle
    const themes = ['light', 'dark', 'ocean'];
    const currentIndex = themes.indexOf(theme);
    const nextIndex = (currentIndex + 1) % themes.length;
    const nextTheme = themes[nextIndex];
    
    // Update state
    setTheme(nextTheme);
    
    // Update DOM classes
    document.documentElement.classList.remove('dark', 'ocean');
    if (nextTheme !== 'light') {
      document.documentElement.classList.add(nextTheme);
    }
    
    // Save to localStorage
    localStorage.setItem('theme', nextTheme);
    
    // If user preferences are stored in backend, update them here
    // if (currentUser) { api.updateUserPreferences(currentUser.id, { theme: nextTheme }); }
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
  
  // Check if user is not authenticated and not on home/login page
  if (!currentUser && location.pathname !== '/' && location.pathname !== '/home') {
    if (localStorage.getItem('authToken')) {
      // Still waiting for user data perhaps, or bad token state.
      return <div className="flex justify-center items-center h-screen">Loading user...</div>;
    } else {
      // Redirect to home/login page if not authenticated
      navigate('/');
      return null;
    }
  }

  if ((location.pathname === "/" || location.pathname === "/home") && !currentUser) {
      return <div className={`h-screen overflow-hidden ${theme === 'dark' || theme === 'ocean' ? 'dark' : ''}`}>{children}</div>;
  }

  // If still no currentUser after checks and not on Home, redirect to home
  if (!currentUser && location.pathname !== '/' && location.pathname !== '/home') {
    console.warn("Layout: No current user and not on Home page. Redirecting to login...");
    navigate('/');
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 dark:bg-slate-900 p-4">
        <p className="mb-4">Redirecting to login...</p>
      </div>
    );
  }


  const menuItems = [
    {
      name: "Dashboard",
      icon: <MonitorPlay className="w-5 h-5" />,
      path: "/dashboard",
      matchPath: ["", "dashboard", "Dashboard"]
    },
    {
      name: 'App Catalog',
      path: '/catalog',
      icon: <Layers className="w-5 h-5" />,
      matchPath: ["catalog"]
    },
    {
      name: "Virtual Machines",
      icon: <Server className="w-5 h-5" />,
      path: "/virtual-machines",
      matchPath: ["virtual-machines", "VirtualMachines"]
    },
    {
      name: "Projects",
      icon: <Layers className="w-5 h-5" />,
      path: "/projects",
      matchPath: ["projects", "Projects"]
    },
    {
      name: "Containers",
      icon: <Container className="w-5 h-5" />,
      path: "/containers",
      matchPath: ["containers", "Containers"]
    },
    {
      name: "Editor",
      icon: <FileCode className="w-5 h-5" />,
      path: "/editor",
      matchPath: ["editor", "Editor"]
    },
    {
      name: "Logs",
      icon: <Terminal className="w-5 h-5" />,
      path: "/logs",
      matchPath: ["logs", "Logs"]
    },
    {
      name: "Settings",
      icon: <Settings className="w-5 h-5" />,
      path: "/settings",
      matchPath: ["settings", "Settings"]
    }
  ];

  const isActive = (menuItem) => {
    if (!menuItem || !menuItem.matchPath) return false;
    const currentPath = location.pathname.replace(/^\/+|\/+$/g, '').split('/').pop() || 'Dashboard';
    return menuItem.matchPath.some(path => path === currentPath);
  };

  return (
    <div className={`h-screen flex overflow-hidden ${theme === 'dark' || theme === 'ocean' ? 'dark' : ''}`}>

      {/* Sidebar - Desktop */}
      <div className={cn(
        "hidden md:flex md:flex-shrink-0",
        theme === 'dark' || theme === 'ocean' ? "bg-gray-900" : "bg-white" // Base44 uses bg-slate-800 for dark sidebar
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
                      isActive(item)
                        ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                    )}
                  >
                    {React.cloneElement(item.icon, {
                      className: cn(
                        "mr-3 flex-shrink-0 h-5 w-5",
                        isActive(item)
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
                  <Button variant="ghost" size="icon" onClick={toggleTheme} title={`Switch to ${theme === 'light' ? 'dark' : theme === 'dark' ? 'ocean' : 'light'} mode`}>
                    {theme === 'light' ? (
                      <Moon className="h-5 w-5 text-gray-500" />
                    ) : theme === 'dark' ? (
                      <Sun className="h-5 w-5 text-gray-300" />
                    ) : (
                      // Ocean theme icon
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        width="20" 
                        height="20" 
                        viewBox="0 0 24 24" 
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="2" 
                        strokeLinecap="round" 
                        strokeLinejoin="round"
                        className="h-5 w-5 text-cyan-400"
                      >
                        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                        <path d="M3.29 7 12 12l8.71-5" />
                        <path d="M12 22.08V12" />
                      </svg>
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
          theme === 'dark' || theme === 'ocean' ? "bg-gray-900" : "bg-white"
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
                  isActive(item)
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                )}
                onClick={() => setSidebarOpen(false)}
              >
                {React.cloneElement(item.icon, {
                  className: cn(
                    "mr-4 flex-shrink-0 h-6 w-6",
                    isActive(item)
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
            <div className="flex items-center space-x-3">
              <div className={`w-8 h-8 rounded-full ${currentUser?.role === 'admin' ? 'bg-red-500' : 'bg-blue-500'} flex items-center justify-center text-white font-semibold`}>
                {currentUser?.fullName?.charAt(0)?.toUpperCase() || currentUser?.email?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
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
            <div className="flex items-center space-x-2">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors relative"
                aria-label={`Switch theme (current: ${theme})`}
                title={`Current theme: ${theme}`}
              >
                {theme === 'light' ? (
                  <Sun className="h-5 w-5" />
                ) : theme === 'dark' ? (
                  <Moon className="h-5 w-5" />
                ) : (
                  <svg 
                    xmlns="http://www.w3.org/2000/svg" 
                    width="20" 
                    height="20" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                    className="h-5 w-5 text-cyan-400"
                  >
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <path d="M3.29 7 12 12l8.71-5" />
                    <path d="M12 22.08V12" />
                  </svg>
                )}
                <span className="absolute -top-1 -right-1 text-[10px] bg-blue-500 text-white rounded-full h-4 w-4 flex items-center justify-center">
                  {theme === 'light' ? 'L' : theme === 'dark' ? 'D' : 'O'}
                </span>
              </button>
              <Button 
                variant="outline" 
                size="sm"
                className="flex items-center"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-1" /> Logout
              </Button>
            </div>
          </div>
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

