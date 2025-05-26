
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Terminal, Monitor, AlertTriangle } from "lucide-react";

export default function VMSetupGuide() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Terminal className="w-5 h-5" />
          SSH Key Setup Guide
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Alert className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Before adding a VM, you'll need to set up SSH key authentication. Follow the guide below based on your system.
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="linux">
          <TabsList>
            <TabsTrigger value="linux">Linux/macOS</TabsTrigger>
            <TabsTrigger value="windows">Windows</TabsTrigger>
          </TabsList>

          <TabsContent value="linux" className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">1. Generate SSH Key Pair</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# Generate a new SSH key pair
ssh-keygen -t ed25519 -C "your_email@example.com"

# Press enter to save in default location (~/.ssh/id_ed25519)
# Enter a secure passphrase when prompted`}
              </pre>
            </div>

            <div>
              <h3 className="font-medium mb-2">2. Copy Public Key to VM</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# Copy your public key to the VM
ssh-copy-id username@vm_hostname

# Or manually add to ~/.ssh/authorized_keys on the VM
cat ~/.ssh/id_ed25519.pub | ssh username@vm_hostname "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"`}
              </pre>
            </div>

            <div>
              <h3 className="font-medium mb-2">3. Test Connection</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# Try connecting to verify setup
ssh username@vm_hostname`}
              </pre>
            </div>
          </TabsContent>

          <TabsContent value="windows" className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">1. Install OpenSSH Client</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# Open PowerShell as Administrator and run:
Add-WindowsCapability -Online -Name OpenSSH.Client~~~~0.0.1.0`}
              </pre>
            </div>

            <div>
              <h3 className="font-medium mb-2">2. Generate SSH Key Pair</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# In PowerShell:
ssh-keygen -t ed25519 -C "your_email@example.com"

# Keys will be saved in: %USERPROFILE%\\.ssh\\id_ed25519`}
              </pre>
            </div>

            <div>
              <h3 className="font-medium mb-2">3. Copy Public Key to VM</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# Using PowerShell:
type $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh username@vm_hostname "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys"

# Or manually copy the content of id_ed25519.pub to the VM's ~/.ssh/authorized_keys file`}
              </pre>
            </div>

            <div>
              <h3 className="font-medium mb-2">4. Test Connection</h3>
              <pre className="bg-gray-100 p-3 rounded-md text-sm overflow-x-auto">
                {`# Try connecting:
ssh username@vm_hostname`}
              </pre>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-4">
          <h3 className="font-medium mb-2">Required Information for VM Setup</h3>
          <ul className="list-disc pl-5 space-y-2">
            <li><strong>Username:</strong> The SSH user account on the VM</li>
            <li><strong>Hostname:</strong> IP address or hostname of the VM</li>
            <li><strong>Private Key:</strong> Content of your private key file (id_ed25519)</li>
          </ul>
        </div>

        <Alert className="mt-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Keep your private key secure and never share it. The public key (id_ed25519.pub) is safe to share and should be added to the VM.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
