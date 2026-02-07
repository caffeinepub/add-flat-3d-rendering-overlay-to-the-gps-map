import { useState, useEffect, useCallback } from 'react';
import { Bluetooth, Radio, AlertCircle, Loader2, ShieldAlert, Bell, BellOff, Map as MapIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import RadarDisplay from '@/components/RadarDisplay';
import DeviceList from '@/components/DeviceList';
import CellularRadarDisplay from '@/components/CellularRadarDisplay';
import CellularNetworkList from '@/components/CellularNetworkList';
import Flat3DMapDisplay from '@/components/Flat3DMapDisplay';
import PayPalButton from '@/components/PayPalButton';
import LoginButton from '@/components/LoginButton';
import FounderModal from '@/components/FounderModal';
import ProfileSetupModal from '@/components/ProfileSetupModal';
import { useInternetIdentity } from '@/hooks/useInternetIdentity';
import { useGetPaypalConfig } from '@/hooks/useQueries';
import { toast } from 'sonner';
import type { BluetoothLEScan, BluetoothAdvertisingEvent } from '@/lib/bluetooth';
import type { CellularNetworkInfo, IMSIThreat } from '@/lib/cellular';
import type { BluetoothDeviceInfo } from '@/lib/bluetooth-types';
import { CellularDetector } from '@/lib/cellularDetection';

export default function Scanner() {
  const { identity } = useInternetIdentity();
  
  const isAuthenticated = !!identity;
  const [showProfileSetup, setShowProfileSetup] = useState(false);

  // Fetch PayPal config
  const { data: paypalConfig } = useGetPaypalConfig();

  // Check if user needs to set up email
  useEffect(() => {
    if (isAuthenticated) {
      const storedEmail = localStorage.getItem('userEmail');
      if (!storedEmail) {
        setShowProfileSetup(true);
      }
    }
  }, [isAuthenticated]);

  // Bluetooth state
  const [bluetoothDevices, setBluetoothDevices] = useState<Map<string, BluetoothDeviceInfo>>(new Map());
  const [isBluetoothScanning, setIsBluetoothScanning] = useState(false);
  const [bluetoothError, setBluetoothError] = useState<string | null>(null);
  const [bluetoothSupported, setBluetoothSupported] = useState(true);
  const [scanInstance, setScanInstance] = useState<BluetoothLEScan | null>(null);
  const [scanMethod, setScanMethod] = useState<'requestLEScan' | 'requestDevice' | null>(null);

  // Cellular state
  const [cellularNetworks, setCellularNetworks] = useState<CellularNetworkInfo[]>([]);
  const [cellularThreats, setCellularThreats] = useState<IMSIThreat[]>([]);
  const [isCellularScanning, setIsCellularScanning] = useState(false);
  const [cellularDetector] = useState(() => new CellularDetector());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState<'bluetooth' | 'cellular'>('bluetooth');
  const [showMap, setShowMap] = useState(false);
  const [founderModalOpen, setFounderModalOpen] = useState(false);

  // Audio for alerts
  const [alertAudio] = useState(() => {
    const audio = new Audio();
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = 800;
    gainNode.gain.value = 0.3;
    return { audioContext, oscillator, gainNode };
  });

  // Check Bluetooth support and available methods
  useEffect(() => {
    console.log('[Bluetooth] Checking browser support...');
    
    if (!navigator.bluetooth) {
      console.error('[Bluetooth] Web Bluetooth API is not available');
      setBluetoothSupported(false);
      setBluetoothError('Web Bluetooth API is not supported in this browser. Please use Chrome, Edge, or Opera.');
      return;
    }

    console.log('[Bluetooth] Web Bluetooth API is available');

    if (typeof navigator.bluetooth.requestLEScan === 'function') {
      console.log('[Bluetooth] requestLEScan method is available (experimental)');
      setScanMethod('requestLEScan');
    } else {
      console.log('[Bluetooth] requestLEScan not available, will use requestDevice fallback');
      setScanMethod('requestDevice');
    }
  }, []);

  // Play alert sound
  const playAlertSound = useCallback(() => {
    if (!soundEnabled) return;
    
    try {
      const { audioContext, oscillator, gainNode } = alertAudio;
      const newOscillator = audioContext.createOscillator();
      const newGain = audioContext.createGain();
      
      newOscillator.connect(newGain);
      newGain.connect(audioContext.destination);
      newOscillator.frequency.value = 800;
      newGain.gain.value = 0.3;
      
      newOscillator.start();
      newGain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      newOscillator.stop(audioContext.currentTime + 0.5);
    } catch (err) {
      console.error('[Audio] Failed to play alert sound:', err);
    }
  }, [soundEnabled, alertAudio]);

  // Monitor for new threats
  useEffect(() => {
    if (cellularThreats.length > 0) {
      const criticalThreats = cellularThreats.filter(t => t.threatLevel === 'critical' || t.threatLevel === 'high');
      if (criticalThreats.length > 0) {
        playAlertSound();
      }
    }
  }, [cellularThreats, playAlertSound]);

  // Bluetooth functions
  const calculateDistance = (rssi: number): number => {
    const measuredPower = -59;
    const n = 2.5;
    const distance = Math.pow(10, (measuredPower - rssi) / (10 * n));
    return Math.max(0.1, Math.min(50, distance));
  };

  // Clean up old devices
  useEffect(() => {
    if (!isBluetoothScanning) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setBluetoothDevices((prev) => {
        const updated = new Map(prev);
        let removed = false;
        
        updated.forEach((device, id) => {
          if (now - device.lastSeen > 10000) {
            updated.delete(id);
            removed = true;
          }
        });

        return removed ? updated : prev;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [isBluetoothScanning]);

  const handleAdvertisementReceived = useCallback((event: BluetoothAdvertisingEvent) => {
    console.log('[Bluetooth] Advertisement received:', {
      deviceId: event.device.id,
      deviceName: event.device.name,
      rssi: event.rssi,
    });

    const device = event.device;
    const rssi = event.rssi || -100;
    const distance = calculateDistance(rssi);

    const deviceInfo: BluetoothDeviceInfo = {
      id: device.id,
      name: device.name || 'Unknown Device',
      rssi,
      distance,
      type: 'BLE',
      lastSeen: Date.now(),
    };

    setBluetoothDevices((prev) => {
      const updated = new Map(prev);
      updated.set(device.id, deviceInfo);
      return updated;
    });
  }, []);

  const startBluetoothScanWithRequestLEScan = async () => {
    console.log('[Bluetooth] Starting scan with requestLEScan...');
    
    try {
      if (!navigator.bluetooth || typeof navigator.bluetooth.requestLEScan !== 'function') {
        throw new Error('requestLEScan is not supported. Please enable experimental web platform features in chrome://flags');
      }

      const options = {
        acceptAllAdvertisements: true,
        keepRepeatedDevices: true,
      };

      console.log('[Bluetooth] Requesting LEScan with options:', options);

      const scan = await navigator.bluetooth.requestLEScan(options);

      console.log('[Bluetooth] Scan started successfully:', {
        active: scan.active,
        acceptAllAdvertisements: scan.acceptAllAdvertisements,
        keepRepeatedDevices: scan.keepRepeatedDevices,
      });

      setScanInstance(scan);
      navigator.bluetooth.addEventListener('advertisementreceived', handleAdvertisementReceived);

      toast.success('Bluetooth scanning started', {
        description: 'Listening for nearby Bluetooth devices...',
      });

      setTimeout(() => {
        if (scan.active) {
          console.log('[Bluetooth] Auto-stopping scan after 30 seconds');
          stopBluetoothScan();
        }
      }, 30000);
    } catch (err) {
      console.error('[Bluetooth] requestLEScan failed:', err);
      throw err;
    }
  };

  const startBluetoothScanWithRequestDevice = async () => {
    console.log('[Bluetooth] Starting scan with requestDevice fallback...');
    
    try {
      if (!navigator.bluetooth || typeof navigator.bluetooth.requestDevice !== 'function') {
        throw new Error('requestDevice is not supported');
      }

      console.log('[Bluetooth] Requesting device with acceptAllDevices...');

      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [],
      });

      console.log('[Bluetooth] Device selected:', {
        id: device.id,
        name: device.name,
      });

      const deviceInfo: BluetoothDeviceInfo = {
        id: device.id,
        name: device.name || 'Unknown Device',
        rssi: -70,
        distance: calculateDistance(-70),
        type: 'BLE',
        lastSeen: Date.now(),
      };

      setBluetoothDevices((prev) => {
        const updated = new Map(prev);
        updated.set(device.id, deviceInfo);
        return updated;
      });

      toast.success('Bluetooth device found', {
        description: `Found: ${device.name || 'Unknown Device'}. Click scan again to find more devices.`,
      });

      setIsBluetoothScanning(false);
    } catch (err) {
      console.error('[Bluetooth] requestDevice failed:', err);
      throw err;
    }
  };

  const startBluetoothScan = async () => {
    console.log('[Bluetooth] Starting Bluetooth scan...');
    
    if (!navigator.bluetooth) {
      const errorMsg = 'Bluetooth is not supported in this browser.';
      console.error('[Bluetooth]', errorMsg);
      setBluetoothError(errorMsg);
      toast.error('Bluetooth not supported', {
        description: 'Please use Chrome, Edge, or Opera browser.',
      });
      return;
    }

    try {
      setBluetoothError(null);
      setIsBluetoothScanning(true);
      setBluetoothDevices(new Map());

      if (scanMethod === 'requestLEScan') {
        await startBluetoothScanWithRequestLEScan();
      } else {
        await startBluetoothScanWithRequestDevice();
      }
    } catch (err) {
      console.error('[Bluetooth] Scan failed:', err);
      
      const errorMessage = err instanceof Error ? err.message : 'Failed to start scanning';
      setBluetoothError(errorMessage);
      setIsBluetoothScanning(false);
      
      let description = errorMessage;
      if (errorMessage.includes('requestLEScan')) {
        description = 'Enable experimental features in chrome://flags/#enable-experimental-web-platform-features or use the device picker instead.';
      } else if (errorMessage.includes('User cancelled')) {
        description = 'Device selection was cancelled. Try again to scan for devices.';
      } else if (errorMessage.includes('NotFoundError')) {
        description = 'No Bluetooth devices found. Make sure Bluetooth is enabled and devices are nearby.';
      }
      
      toast.error('Bluetooth scan failed', {
        description,
      });
    }
  };

  const stopBluetoothScan = () => {
    console.log('[Bluetooth] Stopping scan...');
    
    if (scanInstance) {
      try {
        scanInstance.stop();
        console.log('[Bluetooth] Scan instance stopped');
      } catch (err) {
        console.error('[Bluetooth] Error stopping scan:', err);
      }
      setScanInstance(null);
    }
    
    if (navigator.bluetooth) {
      try {
        navigator.bluetooth.removeEventListener('advertisementreceived', handleAdvertisementReceived);
        console.log('[Bluetooth] Event listener removed');
      } catch (err) {
        console.error('[Bluetooth] Error removing event listener:', err);
      }
    }
    
    setIsBluetoothScanning(false);
    
    toast.info('Bluetooth scanning stopped', {
      description: `Found ${bluetoothDevices.size} device${bluetoothDevices.size !== 1 ? 's' : ''}`,
    });
  };

  // Cellular functions
  const startCellularScan = async () => {
    console.log('[Cellular] Starting cellular scan...');
    setIsCellularScanning(true);
    setCellularNetworks([]);
    setCellularThreats([]);

    toast.info('Cellular scanning started', {
      description: 'Analyzing nearby cellular networks...',
    });

    const scanInterval = setInterval(async () => {
      try {
        const networks = await cellularDetector.scanNetworks();
        const threats = cellularDetector.detectThreats(networks);
        
        console.log('[Cellular] Scan results:', {
          networksFound: networks.length,
          threatsDetected: threats.length,
        });
        
        setCellularNetworks(networks);
        setCellularThreats(threats);

        const newCriticalThreats = threats.filter(t => t.threatLevel === 'critical');
        if (newCriticalThreats.length > 0) {
          console.warn('[Cellular] CRITICAL THREAT DETECTED:', newCriticalThreats[0]);
          toast.error('CRITICAL: Potential IMSI Catcher Detected!', {
            description: newCriticalThreats[0].reason,
            duration: 5000,
          });
        }
      } catch (err) {
        console.error('[Cellular] Scan error:', err);
      }
    }, 3000);

    (window as any).__cellularScanInterval = scanInterval;

    setTimeout(() => {
      console.log('[Cellular] Auto-stopping scan after 30 seconds');
      stopCellularScan();
    }, 30000);
  };

  const stopCellularScan = () => {
    console.log('[Cellular] Stopping scan...');
    
    const interval = (window as any).__cellularScanInterval;
    if (interval) {
      clearInterval(interval);
      delete (window as any).__cellularScanInterval;
    }
    
    setIsCellularScanning(false);
    
    toast.info('Cellular scanning stopped', {
      description: `Found ${cellularNetworks.length} network${cellularNetworks.length !== 1 ? 's' : ''}, ${cellularThreats.length} threat${cellularThreats.length !== 1 ? 's' : ''}`,
    });
  };

  const bluetoothDevicesArray = Array.from(bluetoothDevices.values());
  const criticalThreatCount = cellularThreats.filter(t => t.threatLevel === 'critical' || t.threatLevel === 'high').length;

  return (
    <div className="min-h-screen bg-background">
      {/* Profile Setup Modal */}
      <ProfileSetupModal 
        open={showProfileSetup} 
        onComplete={() => setShowProfileSetup(false)}
      />

      {/* Founder Modal */}
      <FounderModal open={founderModalOpen} onOpenChange={setFounderModalOpen} />

      {/* Header */}
      <header className="border-b border-border/40 bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/30">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <ShieldAlert className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Security Scanner</h1>
                <p className="text-sm text-muted-foreground">Bluetooth & IMSI Catcher Detection</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Founder Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFounderModalOpen(true)}
                className="gap-2 border-primary/30 hover:border-primary/50 hover:bg-primary/5"
              >
                <img
                  src="/assets/generated/founder-button-icon-transparent.dim_32x32.png"
                  alt="Founder"
                  className="h-4 w-4"
                />
                Founder
              </Button>

              {/* Login Button */}
              <LoginButton />

              {/* Map toggle */}
              <div className="flex items-center gap-2">
                <Switch
                  id="map-toggle"
                  checked={showMap}
                  onCheckedChange={setShowMap}
                />
                <Label htmlFor="map-toggle" className="flex items-center gap-1 text-sm cursor-pointer">
                  <MapIcon className="h-4 w-4" />
                  GPS Map
                </Label>
              </div>

              {/* Sound toggle */}
              <div className="flex items-center gap-2">
                <Switch
                  id="sound-toggle"
                  checked={soundEnabled}
                  onCheckedChange={setSoundEnabled}
                />
                <Label htmlFor="sound-toggle" className="flex items-center gap-1 text-sm cursor-pointer">
                  {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                  Sound
                </Label>
              </div>

              {/* Threat indicator */}
              {criticalThreatCount > 0 && (
                <Badge variant="destructive" className="gap-1.5 animate-pulse">
                  <ShieldAlert className="h-3 w-3" />
                  {criticalThreatCount} Alert{criticalThreatCount !== 1 ? 's' : ''}
                </Badge>
              )}

              {/* Scanning indicators */}
              {isBluetoothScanning && (
                <Badge variant="default" className="gap-1.5">
                  <Bluetooth className="h-3 w-3 animate-pulse" />
                  BT Scanning
                </Badge>
              )}
              
              {isCellularScanning && (
                <Badge variant="default" className="gap-1.5">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Cell Scanning
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'bluetooth' | 'cellular')} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="bluetooth" className="gap-2">
              <Bluetooth className="h-4 w-4" />
              Bluetooth Scanner
            </TabsTrigger>
            <TabsTrigger value="cellular" className="gap-2">
              <Radio className="h-4 w-4" />
              Cellular Scanner
            </TabsTrigger>
          </TabsList>

          {/* Bluetooth Tab */}
          <TabsContent value="bluetooth" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bluetooth className="h-5 w-5" />
                  Bluetooth Device Scanner
                </CardTitle>
                <CardDescription>
                  Scan for nearby Bluetooth Low Energy (BLE) devices and monitor their signal strength
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!bluetoothSupported && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Bluetooth Not Supported</AlertTitle>
                    <AlertDescription>
                      {bluetoothError || 'Your browser does not support Web Bluetooth API. Please use Chrome, Edge, or Opera.'}
                    </AlertDescription>
                  </Alert>
                )}

                {bluetoothSupported && bluetoothError && !isBluetoothScanning && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Scan Error</AlertTitle>
                    <AlertDescription>{bluetoothError}</AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-3">
                  {!isBluetoothScanning ? (
                    <Button
                      onClick={startBluetoothScan}
                      disabled={!bluetoothSupported}
                      className="gap-2"
                    >
                      <Bluetooth className="h-4 w-4" />
                      Start Bluetooth Scan
                    </Button>
                  ) : (
                    <Button
                      onClick={stopBluetoothScan}
                      variant="destructive"
                      className="gap-2"
                    >
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Stop Scanning
                    </Button>
                  )}
                </div>

                {bluetoothDevicesArray.length > 0 && (
                  <div className="rounded-lg border border-border bg-muted/30 p-4">
                    <p className="text-sm font-medium">
                      Found {bluetoothDevicesArray.length} device{bluetoothDevicesArray.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                )}

                <Separator />

                {showMap ? (
                  <Flat3DMapDisplay devices={bluetoothDevicesArray} type="bluetooth" />
                ) : (
                  <>
                    <RadarDisplay devices={bluetoothDevicesArray} isScanning={isBluetoothScanning} />
                    <DeviceList devices={bluetoothDevicesArray} />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cellular Tab */}
          <TabsContent value="cellular" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Radio className="h-5 w-5" />
                  Cellular Network Scanner
                </CardTitle>
                <CardDescription>
                  Detect nearby cellular networks and identify potential IMSI catchers
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {criticalThreatCount > 0 && (
                  <Alert variant="destructive">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle>Security Alert</AlertTitle>
                    <AlertDescription>
                      {criticalThreatCount} critical threat{criticalThreatCount !== 1 ? 's' : ''} detected! Review the network list below for details.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-3">
                  {!isCellularScanning ? (
                    <Button
                      onClick={startCellularScan}
                      className="gap-2"
                    >
                      <Radio className="h-4 w-4" />
                      Start Cellular Scan
                    </Button>
                  ) : (
                    <Button
                      onClick={stopCellularScan}
                      variant="destructive"
                      className="gap-2"
                    >
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Stop Scanning
                    </Button>
                  )}
                </div>

                {cellularNetworks.length > 0 && (
                  <div className="rounded-lg border border-border bg-muted/30 p-4">
                    <p className="text-sm font-medium">
                      Found {cellularNetworks.length} network{cellularNetworks.length !== 1 ? 's' : ''}, {cellularThreats.length} threat{cellularThreats.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                )}

                <Separator />

                {showMap ? (
                  <Flat3DMapDisplay networks={cellularNetworks} type="cellular" />
                ) : (
                  <>
                    <CellularRadarDisplay networks={cellularNetworks} threats={cellularThreats} isScanning={isCellularScanning} />
                    <CellularNetworkList networks={cellularNetworks} threats={cellularThreats} />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Payment Section */}
        {isAuthenticated && paypalConfig && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Unlock Full Features</CardTitle>
              <CardDescription>
                Get unlimited access to all scanning features and advanced threat detection
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PayPalButton 
                amount={(Number(paypalConfig.price.value) / 100).toFixed(2)}
                currency={paypalConfig.price.currency}
                productName={paypalConfig.productName}
              />
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-card/30 mt-12">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            <p className="text-sm text-muted-foreground">
              © 2026. Built with ❤️ using{' '}
              <a
                href="https://caffeine.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary hover:underline"
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
