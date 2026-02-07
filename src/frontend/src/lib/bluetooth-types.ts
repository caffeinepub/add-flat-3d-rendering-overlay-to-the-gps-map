// Shared TypeScript types for Bluetooth device information

export interface BluetoothDeviceInfo {
  id: string;
  name: string;
  rssi: number;
  distance: number;
  type: 'BLE' | 'Classic';
  lastSeen: number;
}
