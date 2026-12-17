import { useEffect, useRef } from 'react';

interface ConfettiOverlayProps {
  triggerKey: string | number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vRot: number;
  life: number;
}

const COLORS = ['#e8b85a', '#38bdf8', '#f97316', '#34d399', '#facc15', '#f5f2eb'];

export function ConfettiOverlay({ triggerKey }: ConfettiOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastKeyRef = useRef<string | number>(triggerKey);

  useEffect(() => {
    if (!triggerKey || triggerKey === lastKeyRef.current) return;
    lastKeyRef.current = triggerKey;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const burst: Particle[] = [];
    for (let i = 0; i < 85; i++) {
      burst.push({
        x: canvas.width * (0.2 + Math.random() * 0.6),
        y: canvas.height * 0.28,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 11 - 3,
        size: 6 + Math.random() * 7,
        color: COLORS[i % COLORS.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        life: 110 + Math.random() * 45,
      });
    }
    particlesRef.current = [...particlesRef.current, ...burst];

    if (rafRef.current !== null) return;

    const render = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.vx *= 0.99;
        p.rot += p.vRot;
        p.life -= 1;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life / 35);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }

      if (particlesRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(render);
  }, [triggerKey]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return <canvas ref={canvasRef} className="confetti-canvas" />;
}
