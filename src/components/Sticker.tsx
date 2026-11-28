import { useRef, type CSSProperties } from 'react';

/* Sticker pixel-art fatti a mano, con bordo bianco fustellato.
   Si possono afferrare e spostare (drag), tornano a posto al ricaricamento. */

const PAL: Record<string, string> = {
  k: '#0b2a17', // contorno
  w: '#ffffff',
  y: '#ffc21a', // birra
  o: '#e08600', // birra scura
  h: '#ffe995', // riflesso
  g: '#3ee57e', // neon
  d: '#178a43', // verde scuro
  l: '#b9ffd2', // verde chiaro
  p: '#ff5fcf', // rosa
  q: '#ffb8ee', // rosa chiaro
  b: '#1630d8', // blu
  c: '#a6b4ff', // lilla
  r: '#ff4d3d', // rosso
  v: '#0b4924', // verde scurissimo (centro del tappo)
};

const SPRITES: Record<string, string[]> = {
  mug: [
    '...kkkkkkkk.....',
    '..kwwwwwwwwk....',
    '.kwwwwwwwwwwk...',
    '.kwwkwwwwkwwk...',
    '.kkyyyyyyyykkkk.',
    '.kyhyyyyyyyyk.k.',
    '.kyhyyyoyyyyk.k.',
    '.kyhyyyyyyyyk.k.',
    '.kyhyyyyyoyyk.k.',
    '.kyhyyyyyyyyk.k.',
    '.kyyyoyyyyyykkkk',
    '.kyyyyyyyyyyk...',
    '.kyyyyyyoyyyk...',
    '.kyyyyyyyyyyk...',
    '.kkkkkkkkkkkk...',
  ],
  cap: [
    '...k.k.k.k...',
    '..kkkkkkkkk..',
    '.kkpppppppkk.',
    'kkpqqqpppppkk',
    '.kpqwwwwwppk.',
    'kkpqwppppwpkk',
    '.kppwpkkpwpk.',
    'kkppwppppwpkk',
    '.kpppwwwwppk.',
    'kkpppppppppkk',
    '.kkpppppppkk.',
    '..kkkkkkkkk..',
    '...k.k.k.k...',
  ],
  smile: [
    '....kkkkkk....',
    '..kkyyyyyykk..',
    '.kyyhhyyyyyyk.',
    '.kyhyyyyyyyyk.',
    'kyyykkyykkyyyk',
    'kyyykkyykkyyyk',
    'kyyyyyyyyyyyyk',
    'kyykyyyyyykyyk',
    'kyyykyyyykyyyk',
    '.kyyykkkkyyyk.',
    '.kyyyyyyyyyyk.',
    '..kkyyyyyykk..',
    '....kkkkkk....',
  ],
  hop: [
    '......kk......',
    '.kkk..kdk.kkk.',
    'kgggk.kdkkgggk',
    '.kgggkkdkgggk.',
    '..kkkgddgkkk..',
    '....kgglgk....',
    '...kglggglk...',
    '...kgggglgk...',
    '..kglggggglk..',
    '..kggglgggdk..',
    '...kglgggdk...',
    '...kgggldgk...',
    '....kgdggk....',
    '.....kddk.....',
    '......kk......',
  ],
  ball: [
    '....kkkkkk....',
    '..kkwwwwwwkk..',
    '.kwwwkkkkwwwk.',
    '.kwwkkkkkkwwk.',
    'kwwwwkkkkwwwwk',
    'kkwwwwwwwwwwkk',
    'kkkwwwwwwwwkkk',
    'kkwwwkkkkwwwkk',
    'kwwwkkkkkkwwwk',
    '.kwwwkkkkwwwk.',
    '.kwwwwwwwwwwk.',
    '..kkwwwwwwkk..',
    '....kkkkkk....',
  ],
  spark: [
    '.....kk.....',
    '.....kk.....',
    '....kyyk....',
    '....kyyk....',
    '..kkkyykkk..',
    'kkyyyhhyyykk',
    'kkyyyhhyyykk',
    '..kkkyykkk..',
    '....kyyk....',
    '....kyyk....',
    '.....kk.....',
    '.....kk.....',
  ],
  bottle: [
    '....kkkk....',
    '....kppk....',
    '....kkkk....',
    '....kddk....',
    '....kddk....',
    '...kdddlk...',
    '..kddddllk..',
    '.kdddddddlk.',
    '.kwwwwwwwwk.',
    '.kwbbbbbbwk.',
    '.kwbccccbwk.',
    '.kwbbbbbbwk.',
    '.kwwwwwwwwk.',
    '.kddddddddk.',
    '.kdddddddlk.',
    '.kkkkkkkkkk.',
  ],
  heart: [
    '.kkk...kkk.',
    'kpppk.kpppk',
    'kpqqpkppppk',
    'kpqppppppk.',
    'kppppppppk.',
    '.kppppppk..',
    '..kppppk...',
    '...kppk....',
    '....kk.....',
  ],
};

/** Tappo verde visto dall'alto: dentini, riflesso, centro scuro (si legge come una O) */
SPRITES.greencap = [
  '.....k..kk..k.....',
  '....kgkkggkkgk....',
  '...kggkggggkggk...',
  '..k.klllgggggk.k..',
  '.kgklllgggggggkgk.',
  'kggllgddddddgggggk',
  '.kkllddvvvvddggkk.',
  '.kglgdvvvvvvdgggk.',
  'kggggdvvvvvvdggggk',
  'kggggdvvvvvvdggggk',
  '.kgggdvvvvvvdgggk.',
  '.kkggddvvvvddggkk.',
  'kgggggddddddgggggk',
  '.kgkggggggggggkgk.',
  '..k.kggggggggk.k..',
  '...kggkggggkggk...',
  '....kgkkggkkgk....',
  '.....k..kk..k.....',
];

export type StickerKind = keyof typeof SPRITES;
export const STICKER_KINDS = Object.keys(SPRITES) as StickerKind[];

function build(kind: string) {
  const rows = SPRITES[kind];
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const byColor: Record<string, string> = {};
  const border = new Set<string>();
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.' || ch === ' ') return;
      byColor[ch] = (byColor[ch] ?? '') + `M${x} ${y}h1v1h-1z`;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) border.add(`${x + dx},${y + dy}`);
    }),
  );
  const cut = [...border].map((k) => { const [x, y] = k.split(','); return `M${x} ${y}h1v1h-1z`; }).join('');
  return { w, h, byColor, cut };
}
const cache: Record<string, ReturnType<typeof build>> = {};

export default function Sticker({
  kind, size = 84, className = '', style, drag = false, cut = true,
}: { kind: StickerKind; size?: number; className?: string; style?: CSSProperties; drag?: boolean; cut?: boolean }) {
  const s = (cache[kind] ??= build(kind));
  const ref = useRef<HTMLSpanElement>(null);
  const pos = useRef({ x: 0, y: 0 });

  const onDown = (e: React.PointerEvent) => {
    if (!drag || !ref.current) return;
    e.stopPropagation();
    e.preventDefault();
    const el = ref.current;
    const sx = e.clientX - pos.current.x, sy = e.clientY - pos.current.y;
    el.classList.add('held');
    const mv = (ev: PointerEvent) => {
      pos.current = { x: ev.clientX - sx, y: ev.clientY - sy };
      el.style.translate = `${pos.current.x}px ${pos.current.y}px`;
    };
    const up = () => {
      el.classList.remove('held');
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  return (
    <span ref={ref} className={`sticker ${drag ? 'grab' : ''} ${className}`} style={style} onPointerDown={onDown} onClick={(e) => drag && e.stopPropagation()} aria-hidden>
      <svg viewBox={`-1.6 -1.6 ${s.w + 3.2} ${s.h + 3.2}`} width={size} height={(size * (s.h + 3.2)) / (s.w + 3.2)} shapeRendering="crispEdges">
        {cut && <path d={s.cut} fill="#fff" stroke="#fff" strokeWidth="0.6" />}
        {Object.entries(s.byColor).map(([c, d]) => <path key={c} d={d} fill={PAL[c]} />)}
      </svg>
    </span>
  );
}

/** Sticker "a caso ma sempre lo stesso" per un nome */
export function stickerFor(name: string): StickerKind {
  const pool: StickerKind[] = ['mug', 'cap', 'smile', 'hop', 'spark', 'bottle', 'heart', 'ball'];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}
export function toneFor(name: string) {
  const tones = ['pink', 'blue', 'yellow', 'neon'];
  let h = 7;
  for (const ch of name) h = (h * 17 + ch.charCodeAt(0)) >>> 0;
  return tones[h % tones.length];
}
