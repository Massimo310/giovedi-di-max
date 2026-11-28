import { useEffect, useRef } from 'react';

/** Scia di quadratini pixel che segue il cursore dentro una sezione */
export function PixelTrail({ color = '#2fbf68', cell = 28 }: { color?: string; cell?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const host = cv?.parentElement;
    if (!cv || !host) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = cv.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cells = new Map<string, number>();
    let raf = 0, last = performance.now(), w = 0, h = 0;
    const size = () => {
      const r = host.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (const [k, life] of cells) {
        const nl = life - dt / 700;
        if (nl <= 0) { cells.delete(k); continue; }
        cells.set(k, nl);
        const [x, y] = k.split(',').map(Number);
        ctx.globalAlpha = Math.min(1, nl * 1.4);
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
      ctx.globalAlpha = 1;
      raf = cells.size ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / cell);
      const y = Math.floor((e.clientY - r.top) / cell);
      cells.set(`${x},${y}`, 1);
      if (Math.random() < 0.35) cells.set(`${x + (Math.random() < 0.5 ? -1 : 1)},${y + (Math.random() < 0.5 ? -1 : 1)}`, 0.7);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);
    host.addEventListener('pointermove', move);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('pointermove', move); };
  }, [color, cell]);
  return <canvas ref={ref} className="pixel-trail" aria-hidden />;
}

/** Finestrella dentro il titolo: birra con schiuma e bollicine che salgono */
export function BeerWindow({ photo }: { photo?: string | null }) {
  return (
    <span className={`beer-window ${photo ? 'has-photo' : ''}`} aria-hidden style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
      {!photo && (
        <>
          <span className="bw-foam" />
          <span className="bw-bubbles" />
        </>
      )}
    </span>
  );
}

/** Gradini di quadratini pixel, decorazione statica */
export function PixelSteps({ className = '' }: { className?: string }) {
  const cells = [[0, 0], [2, 0], [1, 1], [3, 1], [0, 2], [2, 2], [4, 2], [1, 3], [3, 3], [5, 3]];
  return (
    <svg className={`pixel-steps ${className}`} viewBox="0 0 6 4" aria-hidden shapeRendering="crispEdges">
      {cells.map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" />)}
    </svg>
  );
}
