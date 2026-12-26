"use client";

import { useEffect, useRef } from "react";

/** The drifting dots and lines behind the page, as in the design. Still for visitors who ask for less motion. */
export function NetworkBackground({ className }: { className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    const cx = cv?.getContext("2d");
    if (!cv || !cx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nodes = Array.from({ length: 55 }, () => ({ x: Math.random(), y: Math.random(), dx: (Math.random() - 0.5) / 2500, dy: (Math.random() - 0.5) / 2500 }));
    let frame = 0;
    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      cx.clearRect(0, 0, w, h);
      cx.fillStyle = "#5fe3ff";
      for (const n of nodes) {
        n.x = (n.x + n.dx + 1) % 1;
        n.y = (n.y + n.dy + 1) % 1;
        cx.fillRect(n.x * w, n.y * h, 2, 2);
      }
      nodes.forEach((a, i) => {
        for (const b of nodes.slice(i + 1)) {
          const gap = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h);
          if (gap >= 150) continue;
          cx.strokeStyle = `rgba(95,227,255,${(1 - gap / 150) * 0.3})`;
          cx.beginPath();
          cx.moveTo(a.x * w, a.y * h);
          cx.lineTo(b.x * w, b.y * h);
          cx.stroke();
        }
      });
      if (!still) frame = window.requestAnimationFrame(draw);
    };
    draw();
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
