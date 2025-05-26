
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Container, 
  HardDrive, 
  Network, 
  Settings,
  Clock,
  Tag,
  Cpu
} from 'lucide-react';

export default function ContainerDetails({ container }) {
  if (!container || !container.inspectData) return null;

  const { inspectData } = container;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Container className="w-5 h-5" />
            Basic Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Container ID</h3>
              <p className="mt-1 font-mono">{inspectData.id}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Created</h3>
              <p className="mt-1">{new Date(inspectData.created).toLocaleString()}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Image</h3>
              <p className="mt-1 font-mono">{container.image}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Platform</h3>
              <p className="mt-1">{inspectData.platform || "linux/amd64"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            State
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-medium text-gray-500">Status</h3>
              <Badge className="mt-1">{inspectData.state?.status}</Badge>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">Started At</h3>
              <p className="mt-1">{new Date(inspectData.state?.startedAt).toLocaleString()}</p>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-500">PID</h3>
              <p className="mt-1">{inspectData.state?.pid}</p>
            </div>
            {inspectData.state?.health && (
              <div>
                <h3 className="text-sm font-medium text-gray-500">Health Status</h3>
                <Badge className="mt-1">{inspectData.state.health.status}</Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="w-5 h-5" />
            Network Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(inspectData.networkSettings?.networks || {}).map(([network, config]) => (
              <div key={network} className="border p-3 rounded-md">
                <h3 className="font-medium mb-2">{network}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">IP Address:</span>
                    <span className="ml-2 font-mono">{config.IPAddress}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Gateway:</span>
                    <span className="ml-2 font-mono">{config.Gateway}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">MAC Address:</span>
                    <span className="ml-2 font-mono">{config.MacAddress}</span>
                  </div>
                </div>
              </div>
            ))}
            
            <div className="mt-4">
              <h3 className="font-medium mb-2">Port Mappings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {Object.entries(inspectData.networkSettings?.ports || {}).map(([port, mapping]) => (
                  <div key={port} className="border p-2 rounded-md text-sm">
                    <span className="font-mono">{port}</span>
                    <span className="mx-2">→</span>
                    <span className="font-mono">{mapping?.[0]?.HostPort || 'not mapped'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="w-5 h-5" />
            Mounts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[200px]">
            {inspectData.mounts?.map((mount, index) => (
              <div key={index} className="border p-3 rounded-md mb-2">
                <div className="grid grid-cols-1 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500">Type:</span>
                    <span className="ml-2">{mount.type}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Source:</span>
                    <span className="ml-2 font-mono break-all">{mount.source}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Destination:</span>
                    <span className="ml-2 font-mono break-all">{mount.destination}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Mode:</span>
                    <span className="ml-2">{mount.mode}</span>
                  </div>
                </div>
              </div>
            ))}
          </ScrollArea>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="w-5 h-5" />
              Labels
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              {Object.entries(inspectData.config?.labels || {}).map(([key, value]) => (
                <div key={key} className="border p-2 rounded-md mb-2 text-sm">
                  <div className="font-medium">{key}</div>
                  <div className="text-gray-500 break-all">{value}</div>
                </div>
              ))}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Runtime Config
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {inspectData.config?.cmd && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Command</h3>
                  <pre className="mt-1 bg-gray-100 p-2 rounded-md text-sm">
                    {inspectData.config.cmd.join(' ')}
                  </pre>
                </div>
              )}
              {inspectData.config?.entrypoint && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Entrypoint</h3>
                  <pre className="mt-1 bg-gray-100 p-2 rounded-md text-sm">
                    {Array.isArray(inspectData.config.entrypoint) 
                      ? inspectData.config.entrypoint.join(' ')
                      : inspectData.config.entrypoint}
                  </pre>
                </div>
              )}
              {inspectData.config?.workingDir && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Working Directory</h3>
                  <p className="mt-1 font-mono">{inspectData.config.workingDir}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
