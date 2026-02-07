// Type definitions for Web Bluetooth API features not in standard TypeScript lib

export interface BluetoothLEScanOptions {
  filters?: BluetoothLEScanFilterInit[];
  keepRepeatedDevices?: boolean;
  acceptAllAdvertisements?: boolean;
}

export interface BluetoothLEScanFilterInit {
  services?: BluetoothServiceUUID[];
  name?: string;
  namePrefix?: string;
  manufacturerData?: BluetoothManufacturerDataFilterInit[];
}

export interface BluetoothManufacturerDataFilterInit {
  companyIdentifier: number;
}

export interface BluetoothLEScan {
  active: boolean;
  keepRepeatedDevices: boolean;
  acceptAllAdvertisements: boolean;
  filters: BluetoothLEScanFilterInit[];
  stop(): void;
}

export interface BluetoothAdvertisingEvent extends Event {
  device: BluetoothDevice;
  uuids: string[];
  name?: string;
  appearance?: number;
  txPower?: number;
  rssi?: number;
  manufacturerData: Map<number, DataView>;
  serviceData: Map<string, DataView>;
}

export interface RequestDeviceOptions {
  filters?: BluetoothLEScanFilterInit[];
  optionalServices?: BluetoothServiceUUID[];
  acceptAllDevices?: boolean;
}

export interface BluetoothExtended extends EventTarget {
  requestLEScan(options?: BluetoothLEScanOptions): Promise<BluetoothLEScan>;
  requestDevice(options?: RequestDeviceOptions): Promise<BluetoothDevice>;
  addEventListener(
    type: 'advertisementreceived',
    listener: (this: Bluetooth, ev: BluetoothAdvertisingEvent) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
  removeEventListener(
    type: 'advertisementreceived',
    listener: (this: Bluetooth, ev: BluetoothAdvertisingEvent) => void,
    options?: boolean | EventListenerOptions
  ): void;
}

declare global {
  interface Navigator {
    bluetooth: BluetoothExtended;
  }
}
