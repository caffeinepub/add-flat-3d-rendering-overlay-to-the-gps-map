import { useEffect, useState, useRef, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Text } from '@react-three/drei';
import { MapPin, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { BluetoothDeviceInfo } from '@/lib/bluetooth-types';
import type { CellularNetworkInfo } from '@/lib/cellular';
import { bluetoothToPlaneCoords, cellularToPlaneCoords } from '@/utils/mapCoordinates';
import { isWebGLSupported } from '@/utils/webglSupport';
import * as THREE from 'three';

interface Flat3DMapDisplayProps {
  devices?: BluetoothDeviceInfo[];
  networks?: CellularNetworkInfo[];
  type: 'bluetooth' | 'cellular';
}

interface UserLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

// User marker component (center position)
function UserMarker() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame(({ clock }) => {
    if (meshRef.current) {
      // Gentle pulsing animation
      const scale = 1 + Math.sin(clock.getElapsedTime() * 2) * 0.1;
      meshRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <group position={[0, 0.5, 0]}>
      {/* Base cylinder */}
      <mesh position={[0, 0, 0]} ref={meshRef}>
        <cylinderGeometry args={[0.5, 0.5, 1, 16]} />
        <meshStandardMaterial color="#4169e1" emissive="#4169e1" emissiveIntensity={0.3} />
      </mesh>
      {/* Top sphere */}
      <mesh position={[0, 0.7, 0]}>
        <sphereGeometry args={[0.4, 16, 16]} />
        <meshStandardMaterial color="#6495ed" emissive="#6495ed" emissiveIntensity={0.5} />
      </mesh>
      {/* Glow ring */}
      <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.6, 1.2, 32]} />
        <meshBasicMaterial color="#4169e1" transparent opacity={0.2} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// Bluetooth device marker
function BluetoothMarker({ device }: { device: BluetoothDeviceInfo }) {
  const coords = bluetoothToPlaneCoords(device);
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.5;
    }
  });

  return (
    <group position={[coords.x, 0.3, coords.z]}>
      <mesh ref={meshRef}>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
        <meshStandardMaterial color="#00d4aa" emissive="#00d4aa" emissiveIntensity={0.4} />
      </mesh>
      {/* Label */}
      <Text
        position={[0, 1.2, 0]}
        fontSize={0.4}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.05}
        outlineColor="#000000"
      >
        {device.name.substring(0, 12)}
      </Text>
    </group>
  );
}

// Cellular tower marker
function CellularMarker({ network, index, total }: { network: CellularNetworkInfo; index: number; total: number }) {
  const coords = cellularToPlaneCoords(network, index, total);
  
  // Color based on threat level
  const isThreat = network.signalStrength > 90 || network.signalStrength < 20;
  const color = isThreat ? '#ff4444' : '#ff8800';
  const emissiveIntensity = isThreat ? 0.6 : 0.3;

  return (
    <group position={[coords.x, 0.5, coords.z]}>
      {/* Tower base */}
      <mesh position={[0, 0, 0]}>
        <coneGeometry args={[0.4, 1, 4]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity} />
      </mesh>
      {/* Tower top */}
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.6, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity} />
      </mesh>
      {/* Label */}
      <Text
        position={[0, 1.8, 0]}
        fontSize={0.35}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.05}
        outlineColor="#000000"
      >
        {network.networkType}
      </Text>
    </group>
  );
}

// Ground plane with grid
function GroundPlane() {
  return (
    <group>
      {/* Main ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#1a1a2e" roughness={0.8} metalness={0.2} />
      </mesh>
      
      {/* Grid helper */}
      <gridHelper args={[200, 40, '#2a2a4e', '#1f1f3a']} position={[0, 0.01, 0]} />
      
      {/* Radar circles */}
      {[20, 40, 60].map((radius, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[radius - 0.2, radius + 0.2, 64]} />
          <meshBasicMaterial color="#4169e1" transparent opacity={0.15} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

// Scene setup with lighting
function Scene({ devices, networks, type }: { devices: BluetoothDeviceInfo[]; networks: CellularNetworkInfo[]; type: 'bluetooth' | 'cellular' }) {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 20, 10]} intensity={0.8} castShadow />
      <pointLight position={[0, 10, 0]} intensity={0.5} color="#4169e1" />
      
      {/* Ground */}
      <GroundPlane />
      
      {/* User marker (always at center) */}
      <UserMarker />
      
      {/* Device/Network markers */}
      {type === 'bluetooth' && devices.map((device) => (
        <BluetoothMarker key={device.id} device={device} />
      ))}
      
      {type === 'cellular' && networks.map((network, index) => (
        <CellularMarker key={network.cellId} network={network} index={index} total={networks.length} />
      ))}
    </>
  );
}

// Camera controller
function CameraController() {
  const { camera } = useThree();
  
  useEffect(() => {
    camera.position.set(0, 40, 40);
    camera.lookAt(0, 0, 0);
  }, [camera]);
  
  return null;
}

export default function Flat3DMapDisplay({ devices = [], networks = [], type }: Flat3DMapDisplayProps) {
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [webglSupported, setWebglSupported] = useState(true);

  // Check WebGL support
  useEffect(() => {
    const supported = isWebGLSupported();
    setWebglSupported(supported);
    
    if (!supported) {
      setLocationError('3D rendering is not supported in your browser. WebGL is required.');
      setIsLoadingLocation(false);
    }
  }, []);

  // Request GPS location
  useEffect(() => {
    if (!webglSupported) return;
    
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
  }, [webglSupported]);

  // Fallback if WebGL not supported
  if (!webglSupported) {
    return (
      <div className="relative aspect-square w-full bg-background overflow-hidden rounded-lg border border-border">
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <Alert variant="destructive">
            <MapPin className="h-4 w-4" />
            <AlertDescription>
              3D map rendering is not available in your browser. WebGL support is required. Please try using a modern browser like Chrome, Firefox, or Edge.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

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

      <Canvas shadows className="h-full w-full">
        <Suspense fallback={null}>
          <CameraController />
          <Scene devices={devices} networks={networks} type={type} />
          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            minDistance={10}
            maxDistance={100}
            maxPolarAngle={Math.PI / 2.2}
            target={[0, 0, 0]}
          />
        </Suspense>
      </Canvas>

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

      {/* Controls hint */}
      <div className="absolute bottom-4 left-4 rounded-lg bg-card/90 backdrop-blur-sm px-3 py-2 text-xs shadow-lg border border-border">
        <div className="text-muted-foreground">
          <div>🖱️ Drag to rotate</div>
          <div>🔍 Scroll to zoom</div>
          <div>⌨️ Right-click to pan</div>
        </div>
      </div>
    </div>
  );
}
