import React, { useEffect, useRef } from 'react';

/**
 * Lightweight canvas particle burst (sparks on Six / dust puffs).
 * Cleans up requestAnimationFrame cleanly on unmount.
 */
export default function SparkCanvas({
  active = true,
  count = 28,
  color = '#F6C453',
  originX = 0.25,
  originY = 0.65,
  className = '',
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = canvas.offsetWidth || 380);
    const h = (canvas.height = canvas.offsetHeight || 160);
    const ox = w * originX;
    const oy = h * originY;

    const particles = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.6 + Math.random() * 4.2;
      return {
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 1,
        decay: 0.018 + Math.random() * 0.016,
        size: 1.5 + Math.random() * 2.5,
      };
    });

    let rafId = null;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const p of particles) {
        if (p.life <= 0) continue;
        alive += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.09;
        p.life -= p.decay;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (alive > 0) {
        rafId = requestAnimationFrame(draw);
      }
    };
    rafId = requestAnimationFrame(draw);
    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [active, count, color, originX, originY]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${className}`} />;
}
