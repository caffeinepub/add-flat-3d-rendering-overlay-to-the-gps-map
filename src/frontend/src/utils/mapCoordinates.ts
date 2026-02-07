import type { BluetoothDeviceInfo } from '@/lib/bluetooth-types';
import type { CellularNetworkInfo } from '@/lib/cellular';

/**
 * Convert device/network data to local plane coordinates
 * Returns x, z coordinates (y is height/elevation)
 */

export interface PlaneCoordinate {
  x: number;
  z: number;
}

/**
 * Convert Bluetooth device to plane coordinates
 * Uses distance and hash-based angle for consistent positioning
 */
export function bluetoothToPlaneCoords(device: BluetoothDeviceInfo): PlaneCoordinate {
  // Hash device ID to get consistent angle
  const hash = device.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const angle = (hash % 360) * (Math.PI / 180);
  
  // Scale: 1 meter = 1 unit in 3D space
  const distance = device.distance;
  
  return {
    x: Math.cos(angle) * distance,
    z: Math.sin(angle) * distance,
  };
}

/**
 * Convert cellular network to plane coordinates
 * Uses signal strength and index for positioning
 */
export function cellularToPlaneCoords(network: CellularNetworkInfo, index: number, total: number): PlaneCoordinate {
  // Distribute networks in a circle
  const angle = (index / Math.max(total, 1)) * Math.PI * 2;
  
  // Stronger signal = closer to center
  // Signal strength is 0-100, convert to distance (10-50 units)
  const distance = 10 + ((100 - network.signalStrength) / 100) * 40;
  
  return {
    x: Math.cos(angle) * distance,
    z: Math.sin(angle) * distance,
  };
}

/**
 * Calculate bounds for all coordinates (useful for camera positioning)
 */
export function calculateBounds(coords: PlaneCoordinate[]): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  radius: number;
} {
  if (coords.length === 0) {
    return {
      minX: -10,
      maxX: 10,
      minZ: -10,
      maxZ: 10,
      centerX: 0,
      centerZ: 0,
      radius: 10,
    };
  }

  const minX = Math.min(...coords.map(c => c.x));
  const maxX = Math.max(...coords.map(c => c.x));
  const minZ = Math.min(...coords.map(c => c.z));
  const maxZ = Math.max(...coords.map(c => c.z));

  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  
  const radius = Math.max(
    Math.abs(maxX - minX) / 2,
    Math.abs(maxZ - minZ) / 2,
    10 // Minimum radius
  );

  return { minX, maxX, minZ, maxZ, centerX, centerZ, radius };
}
