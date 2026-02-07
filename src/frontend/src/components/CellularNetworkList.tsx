import { Radio, Signal, AlertTriangle, ShieldAlert, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { CellularNetworkInfo, IMSIThreat } from '@/lib/cellular';

interface CellularNetworkListProps {
  networks: CellularNetworkInfo[];
  threats: IMSIThreat[];
}

export default function CellularNetworkList({ networks, threats }: CellularNetworkListProps) {
  if (networks.length === 0) {
    return (
      <div className="flex h-[500px] flex-col items-center justify-center p-8 text-center">
        <Radio className="mb-4 h-12 w-12 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No cellular networks detected yet</p>
        <p className="mt-1 text-xs text-muted-foreground/70">Start scanning to discover nearby cell towers</p>
      </div>
    );
  }

  const sortedNetworks = [...networks].sort((a, b) => b.signalStrength - a.signalStrength);

  const getNetworkIcon = (type: string) => {
    const iconPath = `/assets/generated/network-${type.toLowerCase()}-icon-transparent.dim_32x32.png`;
    return iconPath;
  };

  const getThreatBadge = (threatLevel: string) => {
    switch (threatLevel) {
      case 'critical':
        return { variant: 'destructive' as const, label: 'CRITICAL' };
      case 'high':
        return { variant: 'destructive' as const, label: 'HIGH' };
      case 'medium':
        return { variant: 'default' as const, label: 'MEDIUM' };
      default:
        return { variant: 'secondary' as const, label: 'LOW' };
    }
  };

  return (
    <div className="divide-y divide-border">
      {sortedNetworks.map((network, index) => {
        const networkThreats = threats.filter(t => t.cellId === network.cellId);
        const hasThreat = networkThreats.length > 0;
        const highestThreat = networkThreats.reduce((max, t) => {
          const levels = { low: 1, medium: 2, high: 3, critical: 4 };
          return levels[t.threatLevel] > levels[max.threatLevel] ? t : max;
        }, networkThreats[0]);

        return (
          <div 
            key={network.cellId} 
            className={`p-4 transition-colors ${hasThreat ? 'bg-destructive/5 hover:bg-destructive/10' : 'hover:bg-muted/50'}`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <img 
                      src={getNetworkIcon(network.networkType)} 
                      alt={network.networkType}
                      className="h-5 w-5"
                    />
                    <h3 className="font-semibold leading-none">
                      {network.operatorName || 'Unknown Operator'}
                    </h3>
                    <Badge variant="outline" className="text-xs">
                      {network.networkType}
                    </Badge>
                    {hasThreat && (
                      <Badge variant={getThreatBadge(highestThreat.threatLevel).variant} className="gap-1">
                        <ShieldAlert className="h-3 w-3" />
                        {getThreatBadge(highestThreat.threatLevel).label}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px]">Cell ID:</span>
                      <span className="font-mono">{network.cellId}</span>
                    </div>
                    {network.mcc && network.mnc && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3" />
                        <span>MCC: {network.mcc} | MNC: {network.mnc}</span>
                        {network.lac && <span>| LAC: {network.lac}</span>}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Signal className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">Signal:</span>
                      <span className="font-semibold">{network.signalStrength}%</span>
                      <div 
                        className={`ml-1 h-2 w-2 rounded-full ${
                          network.signalStrength >= 80 ? 'bg-green-500' :
                          network.signalStrength >= 60 ? 'bg-blue-500' :
                          network.signalStrength >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                        }`} 
                      />
                    </div>
                  </div>
                </div>

                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                  hasThreat ? 'bg-destructive/20 text-destructive' : 'bg-primary/10 text-primary'
                }`}>
                  #{index + 1}
                </div>
              </div>

              {/* Threat Alerts */}
              {networkThreats.length > 0 && (
                <div className="space-y-2 pt-2">
                  {networkThreats.map(threat => (
                    <Alert 
                      key={threat.id} 
                      variant={threat.threatLevel === 'critical' || threat.threatLevel === 'high' ? 'destructive' : 'default'}
                      className="py-2"
                    >
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle className="text-xs font-semibold">Security Alert</AlertTitle>
                      <AlertDescription className="text-xs">
                        {threat.reason}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
