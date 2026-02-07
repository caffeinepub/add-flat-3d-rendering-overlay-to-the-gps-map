import { Bluetooth, Signal, Ruler } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { BluetoothDeviceInfo } from '@/lib/bluetooth-types';

interface DeviceListProps {
  devices: BluetoothDeviceInfo[];
}

export default function DeviceList({ devices }: DeviceListProps) {
  if (devices.length === 0) {
    return (
      <div className="flex h-[500px] flex-col items-center justify-center p-8 text-center">
        <Bluetooth className="mb-4 h-12 w-12 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No devices detected yet</p>
        <p className="mt-1 text-xs text-muted-foreground/70">Start scanning to discover nearby devices</p>
      </div>
    );
  }

  // Sort by distance (closest first)
  const sortedDevices = [...devices].sort((a, b) => a.distance - b.distance);

  const getSignalStrength = (rssi: number): { label: string; color: string } => {
    if (rssi >= -60) return { label: 'Excellent', color: 'bg-green-500' };
    if (rssi >= -70) return { label: 'Good', color: 'bg-blue-500' };
    if (rssi >= -80) return { label: 'Fair', color: 'bg-yellow-500' };
    return { label: 'Weak', color: 'bg-red-500' };
  };

  return (
    <div className="divide-y divide-border">
      {sortedDevices.map((device, index) => {
        const signal = getSignalStrength(device.rssi);
        
        return (
          <div key={device.id} className="p-4 transition-colors hover:bg-muted/50">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Bluetooth className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold leading-none">{device.name}</h3>
                  <Badge variant="outline" className="text-xs">
                    {device.type}
                  </Badge>
                </div>
                
                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px]">ID:</span>
                    <span className="font-mono">{device.id.substring(0, 20)}...</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <div className="flex items-center gap-1.5 text-xs">
                    <Signal className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">RSSI:</span>
                    <span className="font-semibold">{device.rssi} dBm</span>
                    <div className={`ml-1 h-2 w-2 rounded-full ${signal.color}`} />
                    <span className="text-muted-foreground">({signal.label})</span>
                  </div>
                  
                  <Separator orientation="vertical" className="h-4" />
                  
                  <div className="flex items-center gap-1.5 text-xs">
                    <Ruler className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Distance:</span>
                    <span className="font-semibold">~{device.distance.toFixed(1)}m</span>
                  </div>
                </div>
              </div>

              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                #{index + 1}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
