import { useEffect, useRef } from 'react';
import type { BluetoothDeviceInfo } from '@/lib/bluetooth-types';

interface RadarDisplayProps {
  devices: BluetoothDeviceInfo[];
  isScanning: boolean;
}

export default function RadarDisplay({ devices, isScanning }: RadarDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const rotationRef = useRef(0);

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
      // Clear canvas
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Get computed styles for colors
      const isDark = document.documentElement.classList.contains('dark');
      
      // Background
      ctx.fillStyle = isDark ? 'oklch(0.145 0 0)' : 'oklch(1 0 0)';
      ctx.fillRect(0, 0, rect.width, rect.height);

      // Draw concentric circles (range rings)
      ctx.strokeStyle = isDark ? 'oklch(0.269 0 0 / 0.5)' : 'oklch(0.922 0 0 / 0.8)';
      ctx.lineWidth = 1;
      
      for (let i = 1; i <= 4; i++) {
        const radius = (maxRadius / 4) * i;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Distance labels
        ctx.fillStyle = isDark ? 'oklch(0.556 0 0)' : 'oklch(0.556 0 0)';
        ctx.font = '10px system-ui';
        ctx.textAlign = 'center';
        const distance = (50 / 4) * i;
        ctx.fillText(`${distance.toFixed(0)}m`, centerX, centerY - radius + 12);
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

      // Draw scanning sweep if active
      if (isScanning) {
        rotationRef.current = (rotationRef.current + 0.02) % (Math.PI * 2);
        
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, maxRadius);
        gradient.addColorStop(0, isDark ? 'oklch(0.488 0.243 264.376 / 0.3)' : 'oklch(0.646 0.222 41.116 / 0.3)');
        gradient.addColorStop(0.5, isDark ? 'oklch(0.488 0.243 264.376 / 0.1)' : 'oklch(0.646 0.222 41.116 / 0.1)');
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

      // Draw devices
      devices.forEach((device) => {
        // Calculate position based on distance
        // Distribute devices in a circle pattern based on their ID hash
        const hash = device.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const angle = (hash % 360) * (Math.PI / 180);
        
        // Scale distance to fit radar (max 50m maps to maxRadius)
        const scaledDistance = Math.min(device.distance / 50, 1) * maxRadius;
        
        const x = centerX + Math.cos(angle) * scaledDistance;
        const y = centerY + Math.sin(angle) * scaledDistance;

        // Draw device dot with pulse effect
        const pulseSize = 3 + Math.sin(Date.now() / 500 + hash) * 1;
        
        // Outer glow
        const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, pulseSize * 3);
        glowGradient.addColorStop(0, isDark ? 'oklch(0.696 0.17 162.48 / 0.6)' : 'oklch(0.6 0.118 184.704 / 0.6)');
        glowGradient.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(x, y, pulseSize * 3, 0, Math.PI * 2);
        ctx.fill();

        // Device dot
        ctx.fillStyle = isDark ? 'oklch(0.696 0.17 162.48)' : 'oklch(0.6 0.118 184.704)';
        ctx.beginPath();
        ctx.arc(x, y, pulseSize, 0, Math.PI * 2);
        ctx.fill();

        // Device name (if close enough)
        if (scaledDistance < maxRadius * 0.7) {
          ctx.fillStyle = isDark ? 'oklch(0.985 0 0)' : 'oklch(0.145 0 0)';
          ctx.font = '11px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(device.name.substring(0, 15), x, y - 12);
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
  }, [devices, isScanning]);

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
