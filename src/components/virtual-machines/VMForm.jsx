
import React, { useState, useEffect } from "react";
import * as api from "@/components/services/api"; // CORRECTED IMPORT PATH
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Server, X, KeyRound, Info, AlertTriangle } from "lucide-react";
import VMSetupGuide from "./VMSetupGuide";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";


export default function VMForm({ onClose, editVM = null, onSuccess }) {
  const [formData, setFormData] = useState({
    name: "",
    host: "",
    username: "",
    port: 22, // Default SSH port
    status: "offline",
    description: "",
    os: "",
    private_key_content: "", // Changed from privateKeyPath
    password: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showGuide, setShowGuide] = useState(false); // This can remain client-side

  useEffect(() => {
    if (editVM) {
      setFormData({
        name: editVM.name || "",
        host: editVM.host || "",
        username: editVM.username || "",
        port: editVM.port || 22, // Default to port 22 if not provided
        status: editVM.status || "offline",
        description: editVM.description || "",
        os: editVM.os || "",
        private_key_content: editVM.private_key_content || "",
        password: editVM.password || ""
      });
    } else {
      // Reset for new form
       setFormData({
        name: "", host: "", username: "", port: 22, status: "offline",
        description: "", os: "", private_key_content: "", password: ""
      });
    }
  }, [editVM]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(""); // Clear error on change
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    if (!formData.name.trim() || !formData.host.trim() || !formData.username.trim()) {
      setError("Name, Host, and Username are required.");
      return;
    }
    
    if (!formData.port || formData.port < 1 || formData.port > 65535) {
      setError("Valid port number is required (1-65535).");
      return;
    }

    // Ensure at least one authentication method is provided
    if (!formData.private_key_content && !formData.password) {
      setError("Either SSH Key or Password is required for authentication.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        host: formData.host,
        username: formData.username,
        port: parseInt(formData.port || 22, 10), // Ensure port is a number
        status: formData.status || 'offline',
        description: formData.description,
        operatingSystem: formData.os, // Map os to operatingSystem for backend
        sshKey: formData.private_key_content, // Map private_key_content to sshKey for backend
        password: formData.password
      };
      
      console.log('Submitting VM data:', payload);

      if (editVM) {
        await api.updateVM(editVM.id, payload);
      } else {
        const newVM = await api.createVM(payload);
        
        // Test connection to the new VM
        try {
          console.log('Testing connection to new VM:', newVM.id);
          const connectionResult = await api.testVMConnection(newVM.id);
          if (connectionResult.success) {
            console.log('Connection successful, scanning for containers...');
            // If connection is successful, scan for containers
            await scanVMForContainers(newVM.id);
          }
        } catch (connErr) {
          console.error("Error testing connection to new VM:", connErr);
        }
      }
      onSuccess(); // This will typically close the form and reload data on the parent page
    } catch (err) {
      console.error("Error saving VM:", err);
      if (err.data && err.data.errors) {
        // Format validation errors for display
        const errorMessages = err.data.errors.map(e => `${e.path}: ${e.msg}`).join(', ');
        setError(`Validation error: ${errorMessages}`);
      } else {
        setError(err.message || "Failed to save virtual machine. Please check connection details.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Test connection button can be simplified or removed from form if tested on main page
  // For now, let's keep a simplified version that tests the *current VM being edited* if it has an ID.
  const handleTestConnection = async () => {
    if (!editVM || !editVM.id) {
        setError("Save the VM first to test its connection.");
        return;
    }
    setIsSubmitting(true); // Use same loading state
    setError("");
    try {
        const result = await api.testVMConnection(editVM.id);
        if (result.success) {
            setFormData(prev => ({ ...prev, status: result.vm_status || 'online' }));
            alert(`Connection successful! VM Status: ${result.vm_status}`);
            
            // After successful connection, scan for containers
            scanVMForContainers(editVM.id);
        } else {
            setError(result.message || "Connection test failed.");
            setFormData(prev => ({ ...prev, status: result.vm_status || 'offline' }));
        }
    } catch (err) {
        setError(err.message || "Failed to test connection.");
        setFormData(prev => ({ ...prev, status: 'offline' }));
    } finally {
        setIsSubmitting(false);
    }
  };
  
  // Scan VM for containers
  const scanVMForContainers = async (vmId) => {
    try {
      console.log(`Scanning VM ${vmId} for containers...`);
      const scanResult = await api.scanVMContainers(vmId);
      
      if (scanResult.success) {
        console.log(`Found ${scanResult.count} containers on VM ${vmId}`);
        if (scanResult.count > 0) {
          alert(`Found ${scanResult.count} containers on this VM! You can view and manage them in the Containers section.`);
        }
      } else {
        console.error(`Failed to scan containers on VM ${vmId}:`, scanResult.message);
      }
    } catch (err) {
      console.error(`Error scanning VM ${vmId} for containers:`, err);
    }
  };


  return (
    <Card className="w-full max-w-4xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xl flex items-center gap-2">
          <Server className="w-5 h-5 text-blue-500" />
          {editVM ? "Edit Virtual Machine" : "Add Virtual Machine"}
        </CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </CardHeader>

      <Tabs defaultValue="form">
        <div className="px-6 border-b">
          <TabsList>
            <TabsTrigger value="form">VM Information</TabsTrigger>
            <TabsTrigger value="guide">SSH Key Guide</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="form">
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4 pt-6">
              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Machine Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    placeholder="Production Server"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="host">Host Address</Label>
                  <Input
                    id="host"
                    value={formData.host}
                    onChange={(e) => handleChange("host", e.target.value)}
                    placeholder="192.168.1.100 or hostname"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">SSH Username</Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) => handleChange("username", e.target.value)}
                    placeholder="root or username"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="port">SSH Port</Label>
                  <Input
                    id="port"
                    type="number"
                    min="1"
                    max="65535"
                    value={formData.port}
                    onChange={(e) => handleChange("port", e.target.value)}
                    placeholder="22"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="os">Operating System</Label>
                  <Input
                    id="os"
                    value={formData.os}
                    onChange={(e) => handleChange("os", e.target.value)}
                    placeholder="Ubuntu 20.04 LTS"
                  />
                </div>
              </div>
              
              {/* Status is mostly managed by connection tests, but can be manually set */}
              <div className="space-y-2">
                <Label htmlFor="status">Status (can be manually overridden)</Label>
                <Select 
                  value={formData.status} 
                  onValueChange={(value) => handleChange("status", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Main production server hosting the API services"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="private_key_content">SSH Private Key Content</Label>
                   {/* Guide button logic can remain client-side */}
                </div>
                <Textarea
                  id="private_key_content"
                  value={formData.private_key_content}
                  onChange={(e) => handleChange("private_key_content", e.target.value)}
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----\n...\n-----END OPENSSH PRIVATE KEY-----"
                  rows={5}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500">
                  Paste the entire content of your private key file (e.g., id_ed25519 or id_rsa).
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="flex items-center gap-2">
                  <span>SSH Password</span>
                  <span className="text-xs text-gray-500">(only use if SSH key is not available or fails)</span>
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  placeholder="SSH password (less secure than keys)"
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-between gap-2 pt-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={isSubmitting || !editVM || !editVM.id}
                    title={(!editVM || !editVM.id) ? "Save VM first to test connection" : "Test SSH Connection"}
                >
                    Test Connection
                </Button>
              <div className="flex gap-2">
                <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={onClose}
                    disabled={isSubmitting}
                >
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {editVM ? "Updating..." : "Adding..."}
                    </>
                    ) : (
                    <>{editVM ? "Update Machine" : "Add Machine"}</>
                    )}
                </Button>
              </div>
            </CardFooter>
          </form>
        </TabsContent>

        <TabsContent value="guide">
          <CardContent className="pt-6">
            <VMSetupGuide />
          </CardContent>
        </TabsContent>
      </Tabs>
    </Card>
  );
}
