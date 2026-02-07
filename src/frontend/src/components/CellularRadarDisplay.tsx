import { useEffect, useRef } from 'react';
import type { CellularNetworkInfo, IMSIThreat } from '@/lib/cellular';

interface CellularRadarDisplayProps {
  networks: CellularNetworkInfo[];
  threats: IMSIThreat[];
  isScanning: boolean;
}

export default function CellularRadarDisplay({ networks, threats, isScanning }: CellularRadarDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const rotationRef = useRef(0);
  const pulseRef = useRef(0);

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
    const maxRadius = Math.min(centerX, centerY) - 20;

    const animate = () => {
      ctx.clearRect(0, 0, rect.width, rect.height);

      const isDark = document.documentElement.classList.contains('dark');
      
      // Background
      ctx.fillStyle = isDark ? 'oklch(0.145 0 0)' : 'oklch(1 0 0)';
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Draw concentric circles
      ctx.strokeStyle = isDark ? 'oklch(0.269 0 0 / 0.5)' : 'oklch(0.922 0 0 / 0.8)';
      ctx.lineWidth = 1;
      
      for (let i = 1; i <= 4; i++) {
        const radius = (maxRadius / 4) * i;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Signal strength labels
        ctx.fillStyle = isDark ? 'oklch(0.556 0 0)' : 'oklch(0.556 0 0)';
        ctx.font = '10px system-ui';
        ctx.textAlign = 'center';
        const strength = 100 - (i * 20);
        ctx.fillText(`${strength}%`, centerX, centerY - radius + 12);
      }

      // Draw crosshairs
      ctx.strokeStyle = isDark ? 'oklch(0.269 0 0 / 0.3)' : 'oklch(0.922 0 0 / 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - maxRadius);
      ctx.lineTo(centerX, centerY + maxRadius);
      ctx.moveTo(centerX - maxRadius, centerY);
      ctx.lineTo(centerX + maxRadius, centerY);
      ctx.stroke();

      // Draw scanning sweep
      if (isScanning) {
        rotationRef.current = (rotationRef.current + 0.015) % (Math.PI * 2);
        
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxRadius);
        gradient.addColorStop(0, isDark ? 'oklch(0.65 0.20 41 / 0.3)' : 'oklch(0.70 0.18 41 / 0.3)');
        gradient.addColorStop(0.5, isDark ? 'oklch(0.65 0.20 41 / 0.1)' : 'oklch(0.70 0.18 41 / 0.1)');
        gradient.addColorStop(1, 'transparent');

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(rotationRef.current);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, maxRadius, 0, Math.PI / 3);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.restore();
      }

      // Draw center point
      ctx.fillStyle = isDark ? 'oklch(0.922 0 0)' : 'oklch(0.205 0 0)';
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Pulse animation for threats
      pulseRef.current = (pulseRef.current + 0.05) % (Math.PI * 2);

      // Draw cellular networks
      networks.forEach((network, index) => {
        const hasThreat = threats.some(t => t.cellId === network.cellId);
        
        // Position based on signal strength (stronger = closer to center)
        const normalizedStrength = network.signalStrength / 100;
        const distance = maxRadius * (1 - normalizedStrength * 0.8);
        
        // Distribute around circle based on index
        const angle = (index / Math.max(networks.length, 1)) * Math.PI * 2;
        
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;

        // Draw tower with threat indication
        if (hasThreat) {
          // Pulsing alert glow
          const pulse = Math.sin(pulseRef.current) * 0.5 + 0.5;
          const glowSize = 20 + pulse * 10;
          
          const threat = threats.find(t => t.cellId === network.cellId);
          const alertColor = threat?.threatLevel === 'critical' ? 
            'oklch(0.60 0.25 25 / 0.4)' : 'oklch(0.70 0.20 41 / 0.4)';
          
          const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, glowSize);
          glowGradient.addColorStop(0, alertColor);
          glowGradient.addColorStop(1, 'transparent');
          ctx.fillStyle = glowGradient;
          ctx.beginPath();
          ctx.arc(x, y, glowSize, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw tower icon (triangle)
        const towerSize = hasThreat ? 8 : 6;
        ctx.fillStyle = hasThreat ? 
          'oklch(0.60 0.25 25)' : 
          (isDark ? 'oklch(0.70 0.18 41)' : 'oklch(0.65 0.20 41)');
        
        ctx.beginPath();
        ctx.moveTo(x, y - towerSize);
        ctx.lineTo(x - towerSize * 0.7, y + towerSize * 0.5);
        ctx.lineTo(x + towerSize * 0.7, y + towerSize * 0.5);
        ctx.closePath();
        ctx.fill();

        // Draw network type indicator
        ctx.fillStyle = isDark ? 'oklch(0.985 0 0)' : 'oklch(0.145 0 0)';
        ctx.font = 'bold 9px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(network.networkType, x, y + towerSize + 12);

        // Draw cell ID if not too crowded
        if (networks.length <= 5) {
          ctx.font = '8px system-ui';
          ctx.fillText(network.cellId.substring(0, 6), x, y + towerSize + 22);
        }
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [networks, threats, isScanning]);

  return (
    <div className="relative aspect-square w-full bg-background">
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
