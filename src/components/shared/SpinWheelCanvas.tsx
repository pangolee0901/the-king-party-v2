import { useEffect, useRef } from 'react';

interface SpinWheelCanvasProps {
  slices: string[];
  rotationDeg: number;
  spinning: boolean;
  onSpinEnd?: () => void;
}

const SLICE_COLORS = [
  '#1d4ed8',
  '#ea580c',
  '#0f766e',
  '#b45309',
  '#0369a1',
  '#be123c',
  '#15803d',
  '#334155',
];

export function SpinWheelCanvas({ slices, rotationDeg, spinning, onSpinEnd }: SpinWheelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSpinEndRef = useRef(onSpinEnd);
  onSpinEndRef.current = onSpinEnd;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 340;
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 8;

    ctx.clearRect(0, 0, size, size);
    const count = Math.max(1, slices.length);
    const arc = (Math.PI * 2) / count;

    slices.forEach((label, idx) => {
      const startAngle = -Math.PI / 2 + idx * arc;
      const endAngle = startAngle + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = SLICE_COLORS[idx % SLICE_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#090c11';
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + arc / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px "Noto Sans TC", sans-serif';
      const trimmed = label.length > 13 ? `${label.slice(0, 12)}…` : label;
      ctx.fillText(trimmed, r - 14, 4);
      ctx.restore();
    });

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#090c11';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e8b85a';
    ctx.stroke();
  }, [slices]);

  useEffect(() => {
    if (!spinning) return;
    const timer = window.setTimeout(() => {
      onSpinEndRef.current?.();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [spinning, rotationDeg]);

  return (
    <div className="wheel-stage-wrap">
      <div className="wheel-pointer" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        style={{
          width: 320,
          height: 320,
          borderRadius: '50%',
          transform: `rotate(${rotationDeg}deg)`,
          transition: spinning ? 'transform 3.8s cubic-bezier(0.16, 0.85, 0.18, 1)' : 'none',
          boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
        }}
      />
    </div>
  );
}
