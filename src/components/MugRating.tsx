import { useState } from 'react';
import { MAX_VOTE } from '../lib/types';

// Voto da 1 a 10: dieci boccali, si clicca quello del voto e si riempiono fino a lì
export default function MugRating({ value, onChange, disabled }: { value: number; onChange?: (v: number) => void; disabled?: boolean }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="tap" onMouseLeave={() => setHover(0)}>
      <div className="tap-cells" role="radiogroup">
        {Array.from({ length: MAX_VOTE }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} su ${MAX_VOTE}`}
            title={String(n)}
            className={`tap-cell ${n <= shown ? 'on' : ''} ${hover && n <= hover ? 'preview' : ''}`}
            style={{ ['--i' as string]: n }}
            disabled={disabled}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange?.(n)}
          >
            <svg viewBox="0 0 24 28" aria-hidden>
              <path className="mug-glass" d="M3 6h14v18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <path className="mug-handle" d="M17 10h2.5a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5H17" />
              <path className="mug-foam" d="M2.5 7.5c-1-2 .5-4.5 3-4 1-2 4-2 5 0 1.5-1 4.5-.5 5 1.5 2 .5 2 2.5 1 2.5z" />
            </svg>
          </button>
        ))}
      </div>
      <span className="tap-value">{shown ? shown : '–'}</span>
    </div>
  );
}
