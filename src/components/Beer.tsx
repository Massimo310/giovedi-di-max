import { useEffect, useRef } from 'react';

/**
 * Birra disegnata in canvas: liquido con onda, schiuma e bollicine vere
 * (nascono da punti fissi sul fondo, accelerano e si gonfiano salendo,
 * scappano dal dito/cursore e scoppiano in superficie).
 *
 * liquid=false → solo bollicine leggere (sfondo della pagina).
 */
interface Props {
  /** dove sta la superficie, frazione dall'alto (0 = pieno fino all'orlo) */
  level?: number;
  /** spessore della schiuma in px */
  foam?: number;
  /** quantità di bollicine (1 = normale) */
  density?: number;
  /** all'apertura la birra si versa dal basso */
  pour?: boolean;
  liquid?: boolean;
  className?: string;
}

interface Bubble { x: number; y: number; r: number; vy: number; ph: number; wob: number; a: number }

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export default function Beer({ level = 0.2, foam = 44, density = 1, pour = false, liquid = true, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef(level);
  levelRef.current = level;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0, raf = 0, visible = true;
    let sites: number[] = [];
    let foamDots: { x: number; y: number; r: number }[] = [];
    const bubbles: Bubble[] = [];
    const pointer = { x: -9999, y: -9999 };
    const start = performance.now();
    let last = start;
    let shown = pour ? 1.08 : levelRef.current;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(3, Math.round(w / 120));
      sites = Array.from({ length: n }, (_, i) => ((i + 0.5) * w) / n + (Math.random() - 0.5) * (w / n) * 0.7);
      foamDots = Array.from({ length: Math.round(w / 9) }, () => ({ x: Math.random() * w, y: Math.random(), r: 1 + Math.random() * 3.2 }));
    };

    const spawn = (x: number, y: number) => {
      const small = w < 600 ? 0.85 : 1;
      bubbles.push({
        x, y,
        r: (0.5 + Math.random() * 1.5) * small,
        vy: 0.25 + Math.random() * 0.4,
        ph: Math.random() * Math.PI * 2,
        wob: 0.6 + Math.random() * 1.4,
        a: 0,
      });
    };

    // superficie ondulata
    const surf = (x: number, t: number, base: number) =>
      base + Math.sin(x * 0.011 + t * 1.1) * 3.2 + Math.sin(x * 0.027 - t * 0.7) * 1.8 + Math.sin(x * 0.0045 + t * 0.4) * 2.4;

    const draw = (now: number) => {
      const dt = Math.min(3, (now - last) / 16.67);
      last = now;
      const t = (now - start) / 1000;

      // livello: versata iniziale, poi segue il valore richiesto
      const target = levelRef.current;
      if (pour && now - start < 2200) {
        const k = ease(Math.min(1, (now - start) / 2200));
        shown = 1.08 + (target - 1.08) * k;
      } else {
        shown += (target - shown) * 0.06 * dt;
      }
      const base = h * shown;

      ctx.clearRect(0, 0, w, h);

      if (liquid) {
        // liquido
        const g = ctx.createLinearGradient(0, base, 0, h);
        g.addColorStop(0, '#ffbe2e');
        g.addColorStop(0.35, '#f59a0a');
        g.addColorStop(1, '#a94b00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, surf(x, t, base));
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // riflessi verticali del bicchiere
        const lg = ctx.createLinearGradient(0, 0, w, 0);
        lg.addColorStop(0, 'rgba(255,240,190,0)');
        lg.addColorStop(0.18, 'rgba(255,240,190,0.16)');
        lg.addColorStop(0.24, 'rgba(255,240,190,0)');
        lg.addColorStop(0.78, 'rgba(120,40,0,0)');
        lg.addColorStop(0.9, 'rgba(120,40,0,0.18)');
        lg.addColorStop(1, 'rgba(120,40,0,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(0, base, w, h - base);
      }

      // bollicine
      const rate = (liquid ? 0.55 : 0.22) * density * (w / 900) * dt;
      for (const sx of sites) if (Math.random() < rate * 0.55) spawn(sx + (Math.random() - 0.5) * 3, h + 4);
      if (Math.random() < rate) spawn(Math.random() * w, h + 4);

      const top = liquid ? base + 6 : -10;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.vy = Math.min(liquid ? 2.6 : 1.4, b.vy + 0.012 * dt);
        b.y -= b.vy * dt;
        b.x += Math.sin(t * b.wob * 2 + b.ph) * 0.22 * dt;
        const dx = b.x - pointer.x, dy = b.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110) {
          const d = Math.sqrt(d2) || 1;
          const f = ((110 - d) / 110) * 2.4 * dt;
          b.x += (dx / d) * f;
          b.y += (dy / d) * f * 0.5;
        }
        b.a = Math.min(1, b.a + 0.05 * dt);
        if (b.y < top || b.x < -20 || b.x > w + 20) { bubbles.splice(i, 1); continue; }
        const grow = 1 + (1 - b.y / h) * 0.9;
        const r = b.r * grow;
        const fade = liquid ? b.a : b.a * Math.min(1, b.y / (h * 0.35));
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fillStyle = liquid ? 'rgba(255,236,180,0.22)' : 'rgba(255,190,60,0.05)';
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = liquid ? 'rgba(255,250,232,0.75)' : 'rgba(245,236,217,0.22)';
        ctx.stroke();
        if (r > 1.6) {
          ctx.beginPath();
          ctx.arc(b.x - r * 0.35, b.y - r * 0.35, r * 0.28, 0, Math.PI * 2);
          ctx.fillStyle = liquid ? 'rgba(255,255,255,0.9)' : 'rgba(245,236,217,0.35)';
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (liquid && foam > 0) {
        // schiuma: banda crema con bordo superiore irregolare
        const fg = ctx.createLinearGradient(0, base - foam, 0, base + 8);
        fg.addColorStop(0, '#fffaf0');
        fg.addColorStop(0.7, '#f6e8c8');
        fg.addColorStop(1, '#ebd29c');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(0, surf(0, t, base) + 6);
        for (let x = 0; x <= w + 8; x += 8) {
          const lump = Math.sin(x * 0.05 + t * 0.3) * 2.2 + Math.sin(x * 0.13) * 1.6;
          ctx.lineTo(x, surf(x, t, base) - foam + lump);
        }
        for (let x = w + 8; x >= 0; x -= 8) ctx.lineTo(x, surf(x, t, base) + 6 + Math.sin(x * 0.2 + t) * 1.5);
        ctx.closePath();
        ctx.fill();
        // trama di micro-bolle nella schiuma
        ctx.strokeStyle = 'rgba(190,140,60,0.22)';
        ctx.lineWidth = 0.7;
        for (const f of foamDots) {
          const y = surf(f.x, t, base) - foam * 0.85 + f.y * foam * 0.9;
          ctx.beginPath();
          ctx.arc(f.x, y, f.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    };

    const loop = (now: number) => {
      if (visible && !document.hidden) draw(now);
      else last = now;
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onLeave = () => { pointer.x = pointer.y = -9999; };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    io.observe(cv);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);

    if (reduce) {
      // niente animazione: una sola immagine ferma, con qualche bolla
      shown = levelRef.current;
      for (let i = 0; i < 70 * density; i++) spawn(Math.random() * w, h * (shown + Math.random() * (1 - shown)));
      draw(start + 16);
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [foam, density, pour, liquid]);

  return <canvas ref={ref} className={`beer-canvas ${className}`} aria-hidden />;
}
