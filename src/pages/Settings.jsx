
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { 
  Settings, 
  Save, 
  UserCircle, 
  Moon, 
  Sun, 
  Bell, 
  Clock, 
  Loader2, 
  CheckCircle,
  PanelLeftOpen,
  Shield 
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

export default function SettingsPage() {
  const [user, setUser] = useState(null); // User data from localStorage
  const [loading, setLoading] = useState(true); // Only for initial user load
  const [saving, setSaving] = useState(false); // For cosmetic saving feel
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState({
    autoRefreshLogs: true,
    refreshInterval: 5, // seconds
    theme: localStorage.getItem('theme') || 'light', // 'light', 'dark', or 'ocean'
    sidebarCollapsed: false, // This might be harder to implement globally from here
    notifications: true, // Mocked, no real notification system
    securityAlerts: true // Mocked
  });

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    const storedSettings = localStorage.getItem('appSettings');
    if (storedSettings) {
      const parsedSettings = JSON.parse(storedSettings);
      // Migrate from darkMode boolean to theme string
      if (parsedSettings.darkMode !== undefined) {
        parsedSettings.theme = parsedSettings.darkMode ? 'dark' : 'light';
        delete parsedSettings.darkMode;
      }
      setSettings(parsedSettings);
    }
    setLoading(false);
  }, []);

  const handleSettingChange = (key, value) => {
    setSettings(prev => {
      const newSettings = { ...prev, [key]: value };
      // Save to localStorage immediately on change for persistence
      localStorage.setItem('appSettings', JSON.stringify(newSettings));
      
      if (key === 'theme') {
        // Remove all theme classes first
        document.documentElement.classList.remove('dark', 'ocean');
        // Add the appropriate theme class if not light
        if (value !== 'light') {
          document.documentElement.classList.add(value);
        }
        // Save to theme in localStorage for global theme management
        localStorage.setItem('theme', value);
      }
      
      return newSettings;
    });
    setSaved(false); // Reset saved indicator
  };

  const pseudoSaveChanges = () => { // Simulates saving
    setSaving(true);
    // localStorage saving is already done in handleSettingChange
    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center">
          <Settings className="w-6 h-6 mr-2 text-blue-500" />
          Settings
        </h2>
        <p className="text-gray-500 dark:text-gray-400">
          Manage your account and application preferences.
        </p>
      </div>
      
      {saved && (
        <Alert variant="default" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          <CheckCircle className="h-5 w-5" />
          <AlertDescription>Settings saved to browser!</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="appearance">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="notifications">Preferences</TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Your currently logged-in user details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white text-xl font-semibold">
                  {user?.fullName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <h3 className="font-medium text-lg">{user?.fullName || 'User'}</h3>
                  <p className="text-gray-500 dark:text-gray-400">{user?.email || ''}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 capitalize mt-1">
                    Role: {user?.role || 'user'}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input 
                      id="fullName" 
                      value={user?.fullName || ''} 
                      disabled
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      value={user?.email || ''} 
                      disabled
                    />
                  </div>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  User profile is based on your login.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="appearance" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize the look and feel of the application.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-0.5">
                  <Label>Theme</Label>
                  <p className="text-sm text-gray-500">Choose your preferred theme</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div 
                    className={`p-4 rounded-lg cursor-pointer transition-colors ${settings.theme === 'light' ? 'border-2 border-blue-500 bg-blue-50 dark:bg-gray-800' : 'border border-gray-200 dark:border-gray-700'}`}
                    onClick={() => handleSettingChange('theme', 'light')}
                  >
                    <div className="h-16 bg-white rounded mb-2 border border-gray-200"></div>
                    <div className="text-center text-sm font-medium">Light</div>
                  </div>
                  <div 
                    className={`p-4 rounded-lg cursor-pointer transition-colors ${settings.theme === 'dark' ? 'border-2 border-blue-500 bg-blue-50 dark:bg-gray-800' : 'border border-gray-200 dark:border-gray-700'}`}
                    onClick={() => handleSettingChange('theme', 'dark')}
                  >
                    <div className="h-16 bg-gray-900 rounded mb-2"></div>
                    <div className="text-center text-sm font-medium">Dark</div>
                  </div>
                  <div 
                    className={`p-4 rounded-lg cursor-pointer transition-colors ${settings.theme === 'ocean' ? 'border-2 border-blue-500 bg-blue-50 dark:bg-gray-800' : 'border border-gray-200 dark:border-gray-700'}`}
                    onClick={() => handleSettingChange('theme', 'ocean')}
                  >
                    <div className="h-16 bg-gradient-to-br from-blue-900 to-cyan-800 rounded mb-2"></div>
                    <div className="text-center text-sm font-medium">Ocean</div>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Collapsed Sidebar (Conceptual)</Label>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Start with a collapsed sidebar (requires layout integration).
                  </p>
                </div>
                <Switch
                  checked={settings.sidebarCollapsed}
                  onCheckedChange={(value) => handleSettingChange('sidebarCollapsed', value)}
                  aria-label="Toggle default sidebar state"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="notifications" className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Preferences</CardTitle>
              <CardDescription>
                Configure application behavior.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Auto-Refresh Logs</Label>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Automatically refresh logs when viewing.
                    </p>
                  </div>
                  <Switch
                    checked={settings.autoRefreshLogs}
                    onCheckedChange={(value) => handleSettingChange('autoRefreshLogs', value)}
                    aria-label="Toggle auto-refresh logs"
                  />
                </div>
                
                {settings.autoRefreshLogs && (
                  <div className="pl-0 md:pl-6 pt-2"> {/* No indent on mobile */}
                    <div className="flex items-center space-x-2">
                      <Label htmlFor="refreshInterval" className="text-sm">Refresh interval:</Label>
                      <div className="w-32">
                        <Select
                          value={settings.refreshInterval.toString()}
                          onValueChange={(value) => handleSettingChange('refreshInterval', parseInt(value))}
                        >
                          <SelectTrigger id="refreshInterval">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="3">3 seconds</SelectItem>
                            <SelectItem value="5">5 seconds</SelectItem>
                            <SelectItem value="10">10 seconds</SelectItem>
                            <SelectItem value="30">30 seconds</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Enable Notifications (Mocked)</Label>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Receive mock notifications about container events.
                  </p>
                </div>
                <Switch
                  checked={settings.notifications}
                  onCheckedChange={(value) => handleSettingChange('notifications', value)}
                  aria-label="Toggle notifications"
                />
              </div>
              
              <Separator />
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Security Alerts (Mocked)</Label>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Get mock notifications about security issues.
                  </p>
                </div>
                <Switch
                  checked={settings.securityAlerts}
                  onCheckedChange={(value) => handleSettingChange('securityAlerts', value)}
                   aria-label="Toggle security alerts"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end mt-8">
        <Button 
          onClick={pseudoSaveChanges}
          disabled={saving}
          className="w-full sm:w-auto"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Preferences to Browser
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
