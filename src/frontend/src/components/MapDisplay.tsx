import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { BluetoothDeviceInfo } from '@/lib/bluetooth-types';
import type { CellularNetworkInfo } from '@/lib/cellular';

interface MapDisplayProps {
  devices?: BluetoothDeviceInfo[];
  networks?: CellularNetworkInfo[];
  type: 'bluetooth' | 'cellular';
}

interface UserLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

export default function MapDisplay({ devices = [], networks = [], type }: MapDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Request GPS location
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      setIsLoadingLocation(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocationError(null);
        setIsLoadingLocation(false);
      },
      (error) => {
        let errorMessage = 'Unable to retrieve your location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Please enable location services.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information is unavailable.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.';
            break;
        }
        setLocationError(errorMessage);
        setIsLoadingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Handle mouse events for panning
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev * 1.5, 5));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev / 1.5, 0.5));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Draw map
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    ctx.scale(dpr, dpr);

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const animate = () => {
      ctx.clearRect(0, 0, rect.width, rect.height);

      const isDark = document.documentElement.classList.contains('dark');
      
      // Background with grid pattern
      ctx.fillStyle = isDark ? 'oklch(0.12 0 0)' : 'oklch(0.97 0 0)';
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Apply transformations
      ctx.save();
      ctx.translate(centerX + pan.x, centerY + pan.y);
      ctx.scale(zoom, zoom);

      // Draw grid lines (map-like)
      ctx.strokeStyle = isDark ? 'oklch(0.20 0 0 / 0.3)' : 'oklch(0.90 0 0 / 0.5)';
      ctx.lineWidth = 1 / zoom;
      
      const gridSize = 50;
      const gridExtent = 500;
      
      for (let x = -gridExtent; x <= gridExtent; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, -gridExtent);
        ctx.lineTo(x, gridExtent);
        ctx.stroke();
      }
      
      for (let y = -gridExtent; y <= gridExtent; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(-gridExtent, y);
        ctx.lineTo(gridExtent, y);
        ctx.stroke();
      }

      // Draw radar-like circles around user position
      if (userLocation) {
        ctx.strokeStyle = isDark ? 'oklch(0.65 0.20 250 / 0.2)' : 'oklch(0.65 0.20 250 / 0.15)';
        ctx.lineWidth = 2 / zoom;
        
        for (let i = 1; i <= 3; i++) {
          const radius = i * 80;
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Draw user location marker (center)
        const markerSize = 12 / zoom;
        
        // Outer pulse
        const pulse = Math.sin(Date.now() / 500) * 0.3 + 0.7;
        const pulseGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, markerSize * 2 * pulse);
        pulseGradient.addColorStop(0, isDark ? 'oklch(0.65 0.20 250 / 0.4)' : 'oklch(0.65 0.20 250 / 0.3)');
        pulseGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = pulseGradient;
        ctx.beginPath();
        ctx.arc(0, 0, markerSize * 2 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Main marker
        ctx.fillStyle = isDark ? 'oklch(0.65 0.20 250)' : 'oklch(0.55 0.20 250)';
        ctx.beginPath();
        ctx.arc(0, 0, markerSize, 0, Math.PI * 2);
        ctx.fill();

        // Inner dot
        ctx.fillStyle = isDark ? 'oklch(0.98 0 0)' : 'oklch(1 0 0)';
        ctx.beginPath();
        ctx.arc(0, 0, markerSize / 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Bluetooth devices
      if (type === 'bluetooth' && devices.length > 0) {
        devices.forEach((device) => {
          // Position based on distance and hash-based angle
          const hash = device.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
          const angle = (hash % 360) * (Math.PI / 180);
          
          // Scale: 1 meter = 10 pixels
          const x = Math.cos(angle) * device.distance * 10;
          const y = Math.sin(angle) * device.distance * 10;

          const pinSize = 8 / zoom;

          // Pin shadow
          ctx.fillStyle = 'oklch(0 0 0 / 0.2)';
          ctx.beginPath();
          ctx.arc(x + 1 / zoom, y + 1 / zoom, pinSize, 0, Math.PI * 2);
          ctx.fill();

          // Pin
          ctx.fillStyle = isDark ? 'oklch(0.70 0.17 162)' : 'oklch(0.60 0.12 185)';
          ctx.beginPath();
          ctx.arc(x, y, pinSize, 0, Math.PI * 2);
          ctx.fill();

          // Pin center
          ctx.fillStyle = isDark ? 'oklch(0.98 0 0)' : 'oklch(1 0 0)';
          ctx.beginPath();
          ctx.arc(x, y, pinSize / 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Device label
          if (zoom > 0.8) {
            ctx.fillStyle = isDark ? 'oklch(0.98 0 0)' : 'oklch(0.15 0 0)';
            ctx.font = `${11 / zoom}px system-ui`;
            ctx.textAlign = 'center';
            ctx.fillText(device.name.substring(0, 12), x, y - pinSize - 5 / zoom);
          }
        });
      }

      // Draw Cellular networks
      if (type === 'cellular' && networks.length > 0) {
        networks.forEach((network, index) => {
          // Position based on signal strength and index
          const angle = (index / Math.max(networks.length, 1)) * Math.PI * 2;
          const distance = (100 - network.signalStrength) * 2; // Stronger signal = closer
          
          const x = Math.cos(angle) * distance;
          const y = Math.sin(angle) * distance;

          const towerSize = 10 / zoom;

          // Tower shadow
          ctx.fillStyle = 'oklch(0 0 0 / 0.2)';
          ctx.beginPath();
          ctx.moveTo(x + 1 / zoom, y - towerSize + 1 / zoom);
          ctx.lineTo(x - towerSize * 0.7 + 1 / zoom, y + towerSize * 0.5 + 1 / zoom);
          ctx.lineTo(x + towerSize * 0.7 + 1 / zoom, y + towerSize * 0.5 + 1 / zoom);
          ctx.closePath();
          ctx.fill();

          // Tower
          ctx.fillStyle = isDark ? 'oklch(0.70 0.18 41)' : 'oklch(0.65 0.20 41)';
          ctx.beginPath();
          ctx.moveTo(x, y - towerSize);
          ctx.lineTo(x - towerSize * 0.7, y + towerSize * 0.5);
          ctx.lineTo(x + towerSize * 0.7, y + towerSize * 0.5);
          ctx.closePath();
          ctx.fill();

          // Network type label
          if (zoom > 0.8) {
            ctx.fillStyle = isDark ? 'oklch(0.98 0 0)' : 'oklch(0.15 0 0)';
            ctx.font = `bold ${10 / zoom}px system-ui`;
            ctx.textAlign = 'center';
            ctx.fillText(network.networkType, x, y + towerSize + 15 / zoom);
          }
        });
      }

      ctx.restore();

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [userLocation, devices, networks, type, zoom, pan]);

  return (
    <div className="relative aspect-square w-full bg-background overflow-hidden rounded-lg border border-border">
      {isLoadingLocation && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Acquiring GPS location...</p>
          </div>
        </div>
      )}

      {locationError && (
        <div className="absolute top-4 left-4 right-4 z-10">
          <Alert variant="destructive">
            <MapPin className="h-4 w-4" />
            <AlertDescription>{locationError}</AlertDescription>
          </Alert>
        </div>
      )}

      <canvas
        ref={canvasRef}
        className="h-full w-full cursor-move"
        style={{ width: '100%', height: '100%' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      {/* Map Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <Button
          size="icon"
          variant="secondary"
          onClick={handleZoomIn}
          className="h-10 w-10 shadow-lg"
        >
          <ZoomIn className="h-5 w-5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          onClick={handleZoomOut}
          className="h-10 w-10 shadow-lg"
        >
          <ZoomOut className="h-5 w-5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          onClick={resetView}
          className="h-10 w-10 shadow-lg"
        >
          <Navigation className="h-5 w-5" />
        </Button>
      </div>

      {/* Location Info */}
      {userLocation && (
        <div className="absolute top-4 left-4 rounded-lg bg-card/90 backdrop-blur-sm px-3 py-2 text-xs shadow-lg border border-border">
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span>
              {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}
            </span>
          </div>
          <div className="text-muted-foreground mt-1">
            Accuracy: ±{userLocation.accuracy.toFixed(0)}m
          </div>
        </div>
      )}

      {/* Device/Network Count */}
      <div className="absolute top-4 right-4 rounded-lg bg-card/90 backdrop-blur-sm px-3 py-2 text-xs shadow-lg border border-border">
        <div className="text-muted-foreground">
          {type === 'bluetooth' ? (
            <>
              <span className="font-semibold text-foreground">{devices.length}</span> Bluetooth device{devices.length !== 1 ? 's' : ''}
            </>
          ) : (
            <>
              <span className="font-semibold text-foreground">{networks.length}</span> Cell tower{networks.length !== 1 ? 's' : ''}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
