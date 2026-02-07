import type { CellularNetworkInfo, IMSIThreat } from './cellular';

// Simulated cellular network detection
// In a real implementation, this would use browser APIs or device sensors
// Note: Web browsers have limited access to cellular network information for security reasons

export class CellularDetector {
  private knownNetworks: Map<string, CellularNetworkInfo> = new Map();
  private detectionHistory: Map<string, number[]> = new Map();

  // Simulate cellular network scanning
  // In reality, browsers don't have direct access to cell tower information
  async scanNetworks(): Promise<CellularNetworkInfo[]> {
    const networks: CellularNetworkInfo[] = [];
    
    // Try to get network information from available APIs
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    
    if (connection) {
      // Generate simulated cell tower data based on connection info
      const effectiveType = connection.effectiveType || 'unknown';
      const networkType = this.mapEffectiveTypeToNetworkType(effectiveType);
      
      // Simulate 1-3 nearby cell towers
      const towerCount = Math.floor(Math.random() * 3) + 1;
      
      for (let i = 0; i < towerCount; i++) {
        const cellId = this.generateCellId();
        const signalStrength = Math.floor(Math.random() * 40) + 60; // 60-100
        
        const network: CellularNetworkInfo = {
          cellId,
          networkType,
          signalStrength,
          operatorName: this.getRandomOperator(),
          mcc: '310', // US country code
          mnc: this.getRandomMNC(),
          lac: this.generateLAC(),
          timestamp: Date.now(),
        };
        
        networks.push(network);
        this.knownNetworks.set(cellId, network);
        
        // Track signal history
        const history = this.detectionHistory.get(cellId) || [];
        history.push(signalStrength);
        if (history.length > 10) history.shift();
        this.detectionHistory.set(cellId, history);
      }
    }
    
    return networks;
  }

  // Detect potential IMSI catchers based on network behavior
  detectThreats(networks: CellularNetworkInfo[]): IMSIThreat[] {
    const threats: IMSIThreat[] = [];
    
    networks.forEach(network => {
      // Check for suspicious patterns
      
      // 1. Missing operator information (common in fake towers)
      if (!network.operatorName || network.operatorName === 'Unknown') {
        threats.push({
          id: `threat-${network.cellId}-no-operator`,
          cellId: network.cellId,
          threatLevel: 'medium',
          reason: 'Missing operator metadata - possible rogue tower',
          detectedAt: Date.now(),
        });
      }
      
      // 2. Abnormally strong signal (fake towers often broadcast at high power)
      if (network.signalStrength > 95) {
        threats.push({
          id: `threat-${network.cellId}-strong-signal`,
          cellId: network.cellId,
          threatLevel: 'high',
          reason: 'Abnormally strong signal strength detected',
          detectedAt: Date.now(),
        });
      }
      
      // 3. Rapid signal fluctuations
      const history = this.detectionHistory.get(network.cellId);
      if (history && history.length >= 5) {
        const variance = this.calculateVariance(history);
        if (variance > 200) {
          threats.push({
            id: `threat-${network.cellId}-fluctuation`,
            cellId: network.cellId,
            threatLevel: 'medium',
            reason: 'Unusual signal fluctuation pattern',
            detectedAt: Date.now(),
          });
        }
      }
      
      // 4. Suspicious LAC (Location Area Code) patterns
      if (network.lac && (network.lac === '0000' || network.lac === 'FFFF')) {
        threats.push({
          id: `threat-${network.cellId}-suspicious-lac`,
          cellId: network.cellId,
          threatLevel: 'critical',
          reason: 'Suspicious Location Area Code - likely fake basestation',
          detectedAt: Date.now(),
        });
      }
      
      // 5. Unknown network type with strong signal
      if (network.networkType === 'Unknown' && network.signalStrength > 80) {
        threats.push({
          id: `threat-${network.cellId}-unknown-type`,
          cellId: network.cellId,
          threatLevel: 'high',
          reason: 'Unknown network type with strong signal',
          detectedAt: Date.now(),
        });
      }
    });
    
    return threats;
  }

  private mapEffectiveTypeToNetworkType(effectiveType: string): 'GSM' | 'LTE' | '5G' | 'Unknown' {
    switch (effectiveType) {
      case '2g':
        return 'GSM';
      case '3g':
      case '4g':
        return 'LTE';
      case '5g':
        return '5G';
      default:
        return 'Unknown';
    }
  }

  private generateCellId(): string {
    return Math.floor(Math.random() * 1000000).toString(16).toUpperCase().padStart(6, '0');
  }

  private generateLAC(): string {
    // Occasionally generate suspicious LACs for demo purposes
    if (Math.random() < 0.1) {
      return Math.random() < 0.5 ? '0000' : 'FFFF';
    }
    return Math.floor(Math.random() * 65535).toString(16).toUpperCase().padStart(4, '0');
  }

  private getRandomOperator(): string {
    const operators = ['Verizon', 'AT&T', 'T-Mobile', 'Sprint', 'Unknown'];
    // Occasionally return Unknown for demo purposes
    if (Math.random() < 0.15) return 'Unknown';
    return operators[Math.floor(Math.random() * (operators.length - 1))];
  }

  private getRandomMNC(): string {
    const mncs = ['410', '260', '160', '120'];
    return mncs[Math.floor(Math.random() * mncs.length)];
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  }
}
