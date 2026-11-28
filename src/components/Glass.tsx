import { useId } from 'react';

/* Calice da birra disegnato al tratto, stile serigrafia:
   liquido a puntinato, schiuma, bollicine che salgono, due foglie di luppolo sullo stelo.
   tone="dark" → si appoggia su fondo verde scuro (birra crema)
   tone="light" → su fondo crema (birra verde scura) */

const BOWL = 'M110 70 C100 120 70 190 82 250 C92 310 150 356 188 384 L212 384 C250 356 308 310 318 250 C330 190 300 120 290 70 Z';
const GLASS =
  'M110 70 C100 120 70 190 82 250 C92 310 150 356 188 384 L190 498 C150 504 118 510 118 519 C118 532 282 532 282 519 C282 510 250 504 210 498 L212 384 C250 356 308 310 318 250 C330 190 300 120 290 70';
const FOAM =
  'M100 80 C86 62 104 40 128 46 C132 28 162 22 174 38 C184 20 216 20 224 36 C236 22 266 26 268 44 C292 38 314 60 300 80 C262 92 138 92 100 80 Z';
const LEAF = 'M192 452 C168 420 120 410 80 430 C108 470 158 482 192 452 Z';
const VEINS = 'M192 452 C160 440 122 433 84 431 M156 441 L140 424 M132 436 L118 420 M152 444 L140 462 M128 438 L116 456';

const BUBBLES = [
  [168, 360, 4.5, 0], [200, 366, 3, 1.2], [226, 356, 5, 2.1], [186, 340, 3.5, 3.0],
  [214, 372, 2.5, 0.6], [150, 330, 3, 2.6], [244, 330, 3.5, 1.7], [196, 350, 4, 3.6],
];

export default function Glass({ tone = 'dark', level = 1, size, className = '' }: { tone?: 'dark' | 'light'; level?: number; size?: number; className?: string }) {
  const id = `bowl-${useId().replace(/:/g, '')}`;
  const full = level >= 0.95;
  const top = 384 - Math.max(0, Math.min(1, level)) * (384 - 80);
  const liquid = tone === 'dark' ? 'url(#stip-paper)' : 'url(#stip-ink)';
  return (
    <svg viewBox="40 0 320 540" className={`glass glass-${tone} ${className}`} width={size} aria-hidden>
      <defs>
        <clipPath id={id}><path d={BOWL} /></clipPath>
      </defs>

      {/* foglie di luppolo */}
      {[0, 1].map((m) => (
        <g key={m} transform={m ? 'translate(400 0) scale(-1 1)' : undefined} className="glass-leaf">
          <path d={LEAF} fill="url(#fade-left)" filter="url(#stip-mid)" />
          <path d={LEAF} className="ln" />
          <path d={VEINS} className="ln thin" />
        </g>
      ))}

      {/* liquido */}
      <g clipPath={`url(#${id})`}>
        <g className="glass-liquid">
          <rect x="60" y={top} width="280" height={400 - top} fill="url(#fade-down)" filter={liquid} />
          {!full && level > 0 && <path d={`M60 ${top} h280 v8 h-280z`} className="glass-foamline" />}
          {level > 0 && BUBBLES.filter(([, y]) => y > top + 20).map(([x, y, r, d], i) => (
            <circle key={i} cx={x} cy={y} r={r} className="glass-bubble" style={{ animationDelay: `${-d}s`, ['--rise' as string]: `${Math.max(40, y - top - 16)}px` }} />
          ))}
        </g>
      </g>

      {/* vetro */}
      <path d={GLASS} className="ln" />
      <path d="M150 512 C170 515 230 515 250 512" className="ln thin" />
      <path d="M104 118 C94 160 94 204 104 244" className="ln shine" />
      <path d="M114 262 C124 286 140 304 156 318" className="ln shine" />

      {/* schiuma */}
      {full && (
        <g className="glass-foam">
          <path d="M108 82 C100 96 98 112 104 120 C110 126 116 116 114 104 C113 96 112 90 113 84" className="foam-fill" />
          <path d={FOAM} className="foam-fill" />
          <circle cx="150" cy="62" r="4" className="ln thin" />
          <circle cx="196" cy="48" r="3" className="ln thin" />
          <circle cx="240" cy="60" r="5" className="ln thin" />
          <circle cx="270" cy="70" r="2.5" className="ln thin" />
          <circle cx="128" cy="72" r="2.5" className="ln thin" />
        </g>
      )}
    </svg>
  );
}
