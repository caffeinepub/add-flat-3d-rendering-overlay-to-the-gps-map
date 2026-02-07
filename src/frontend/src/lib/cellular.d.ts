// TypeScript definitions for cellular network APIs
// Note: These APIs are experimental and may not be available in all browsers

export interface CellularNetworkInfo {
  cellId: string;
  networkType: 'GSM' | 'LTE' | '5G' | 'Unknown';
  signalStrength: number; // 0-100
  operatorName?: string;
  mcc?: string; // Mobile Country Code
  mnc?: string; // Mobile Network Code
  lac?: string; // Location Area Code
  timestamp: number;
}

export interface IMSIThreat {
  id: string;
  cellId: string;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  reason: string;
  detectedAt: number;
}

export interface CellularScanResult {
  networks: CellularNetworkInfo[];
  threats: IMSIThreat[];
}

// Simulated cellular network detection
// Real implementation would use Network Information API or similar
export interface NetworkConnection {
  effectiveType?: '2g' | '3g' | '4g' | '5g';
  downlink?: number;
  rtt?: number;
}
