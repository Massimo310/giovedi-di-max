import { useEffect, useRef } from 'react';

// Una bolla segue il cursore e si gonfia sopra ciò che si può toccare.
// Solo con mouse/trackpad: sui telefoni non compare.
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = -100, y = -100, tx = -100, ty = -100, raf = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY;
      const hot = (e.target as HTMLElement)?.closest?.('button, a, select, label, [role="radio"]');
      const field = (e.target as HTMLElement)?.closest?.('input, textarea');
      el.classList.toggle('hot', !!hot && !field);
      el.classList.toggle('hide', !!field);
    };
    const down = () => el.classList.add('press');
    const up = () => el.classList.remove('press');
    const tick = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    el.classList.add('on');
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
    };
  }, []);
  return <div ref={ref} className="cursor" aria-hidden><span /></div>;
}
