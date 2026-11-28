import { useState } from 'react';
import { MAX_VOTE } from '../lib/types';

// Voto da 1 a 10: dieci tacche che si riempiono come un bicchiere alla spina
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
            <span />
          </button>
        ))}
      </div>
      <span className="tap-value">{shown ? shown : '–'}</span>
    </div>
  );
}
