import type { CSSProperties, ReactNode } from 'react';

/* Elementi grafici "da etichetta": tondi a tappo, stemma col luppolo,
   cornice con titolo, filtri a puntinato (stile serigrafia). */

export const INK = '#1b3a2c';
export const PAPER = '#e7eac4';
export const MID = '#6f9d5d';

/** Filtri e sfumature condivisi: vanno montati una volta sola nella pagina. */
export function StippleDefs() {
  const filters: [string, string][] = [['paper', PAPER], ['ink', INK], ['mid', MID]];
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {filters.map(([n, c]) => (
          <filter key={n} id={`stip-${n}`} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="5" stitchTiles="stitch" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -0.8" result="na" />
            <feComposite in="SourceAlpha" in2="na" operator="arithmetic" k1="0" k2="1" k3="-1" k4="0.5" result="mix" />
            <feComponentTransfer in="mix" result="dots">
              <feFuncA type="discrete" tableValues="0 1" />
            </feComponentTransfer>
            <feFlood floodColor={c} />
            <feComposite in2="dots" operator="in" />
          </filter>
        ))}
        {/* sfumature: conta solo l'opacità, il colore lo dà il filtro */}
        <linearGradient id="fade-down" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="1" />
          <stop offset="0.35" stopColor="#000" stopOpacity="0.95" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fade-up" x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="1" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fade-right" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="fade-right-soft" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0.18" />
          <stop offset="1" stopColor="#000" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id="fade-left" x1="1" x2="0" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="1" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </linearGradient>
        <radialGradient id="fade-orb" cx="0.62" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#000" stopOpacity="0.15" />
          <stop offset="1" stopColor="#000" stopOpacity="1" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const pt = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;

/** Tondo a tappo di bottiglia, con spicchi come una fetta di limone */
export function Cap({ size = 44, className = '', style }: { size?: number; className?: string; style?: CSSProperties }) {
  const crimp = Array.from({ length: 48 }, (_, i) => `${i ? 'L' : 'M'}${pt(i % 2 ? 44 : 48, (i / 48) * Math.PI * 2)}`).join(' ') + 'Z';
  const wedges = Array.from({ length: 10 }, (_, k) => {
    const a1 = (k / 10) * Math.PI * 2 + 0.07;
    const a2 = ((k + 1) / 10) * Math.PI * 2 - 0.07;
    return `M${pt(7, a1)} L${pt(30, a1)} A30 30 0 0 1 ${pt(30, a2)} L${pt(7, a2)} Z`;
  });
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className={`cap ${className}`} style={style} aria-hidden>
      <path d={crimp} className="cap-edge" />
      <circle r="38" className="cap-ring" />
      <circle r="34" className="cap-in" />
      {wedges.map((d, i) => <path key={i} d={d} className="cap-wedge" />)}
      <circle r="3.5" className="cap-dot" />
    </svg>
  );
}

/** Stemma: una pigna di luppolo */
export function Crest({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 50" width={size} height={size * 1.25} className="crest" aria-hidden>
      <path d="M20 2v7M20 9c-5-6-13-6-16-1 6 2 12 2 16 1zM20 9c5-6 13-6 16-1-6 2-12 2-16 1z" />
      <path d="M20 10c-9 3-12 12-11 20 1 9 6 15 11 18 5-3 10-9 11-18 1-8-2-17-11-20z" />
      <path d="M10 20c3 3 7 3 10 0 3 3 7 3 10 0M9 28c4 3 7 3 11 0 4 3 7 3 11 0M11 36c3 3 6 3 9 0 3 3 6 3 9 0M14 43c2 2 4 2 6 0 2 2 4 2 6 0" />
    </svg>
  );
}

/** Cornice da etichetta: tondi agli angoli, scritte piccole, titolo in corsivo, riquadro sotto */
export function Lockup({
  fine, title, sub, as = 'h2', titleStyle, className = '',
}: {
  fine: [ReactNode, ReactNode];
  title: ReactNode;
  sub?: ReactNode;
  as?: 'h1' | 'h2';
  titleStyle?: CSSProperties;
  className?: string;
}) {
  const T = as;
  return (
    <div className={`lockup ${className}`}>
      <Cap className="lk-c" />
      <div className="lk-top">
        <span className="lk-line" />
        <span className="lk-fine">{fine[0]}</span>
        <Crest />
        <span className="lk-fine">{fine[1]}</span>
        <span className="lk-line" />
      </div>
      <Cap className="lk-c" />
      <span className="lk-v" />
      <T className="lk-title" style={titleStyle}>{title}</T>
      <span className="lk-v" />
      <Cap className="lk-c" />
      <div className="lk-bottom">
        <span className="lk-line" />
        {sub && <span className="lk-box">{sub}</span>}
        <span className="lk-line" />
      </div>
      <Cap className="lk-c" />
    </div>
  );
}

/** Colonna di bollicine che salgono, come le gocce della reference ma all'insù */
export function BubbleColumn({ n = 9, className = '' }: { n?: number; className?: string }) {
  return (
    <svg viewBox={`0 0 40 ${n * 46}`} className={`bubble-col ${className}`} aria-hidden>
      <g className="bubble-col-g">
        {Array.from({ length: n + 1 }, (_, i) => (
          <circle key={i} cx="20" cy={i * 46 + 23} r={7 + ((i * 3) % 4)} />
        ))}
      </g>
    </svg>
  );
}

/** Fascio di luce a puntinato sotto i tondi */
export function Beam({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 220" preserveAspectRatio="none" className={`beam ${className}`} aria-hidden>
      <path d="M34 0 H66 L100 220 H0 Z" fill="url(#fade-down)" filter="url(#stip-mid)" />
    </svg>
  );
}
