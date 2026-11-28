import { CATEGORIES } from '../lib/categories';
import { isRateable, shortDate } from '../lib/dates';
import { fmtScore, scoreBar } from '../lib/scoring';
import { MAX_VOTE } from '../lib/types';
import { useStore } from '../store';
import { Lockup } from './Ornaments';

export default function Leaderboard({ onOpen }: { onOpen: (id: string) => void }) {
  const { bars, ratings, profiles, settings } = useStore();
  const scored = bars
    .filter(isRateable)
    .map((b) => scoreBar(b, ratings, profiles, settings))
    .sort((a, b) => (b.total ?? -1) - (a.total ?? -1));

  if (!scored.length)
    return (
      <section className="card empty">
        <p className="empty-big">0,00</p>
        <p>Nessun bar ancora visitato. La classifica si riempie dopo il primo giovedì!</p>
      </section>
    );

  return (
    <section className="board">
      <header className="page-head">
        <Lockup fine={['Il Giovedì di Max', `${scored.length} ${scored.length === 1 ? 'bar votato' : 'bar votati'}`]} title="Classifica" />
        <p className="muted board-note">
          Media pesata per ruolo (Co-founder ×{settings.weights.cofounder ?? 2}, Fedelissimi ×{settings.weights.fedelissimo}, Occasionali ×{settings.weights.occasionale})
          {settings.foosball_bonus > 0 && <> · Biliardino +{settings.foosball_bonus}</>}
        </p>
      </header>
      {scored.map((s, i) => {
        const lvl = Math.max(0, Math.min(1, (s.total ?? 0) / (MAX_VOTE + settings.foosball_bonus)));
        return (
          <button
            key={s.bar.id}
            className={`board-row ${i === 0 ? 'top1' : ''}`}
            style={{ ['--lvl' as string]: lvl, ['--d' as string]: `${i * 0.07}s` }}
            onClick={() => onOpen(s.bar.id)}
          >
            <svg className="board-fill" aria-hidden>
              <rect width="100%" height="100%" fill="url(#fade-right-soft)" filter="url(#stip-mid)" />
            </svg>
            <span className="rank">{String(i + 1).padStart(2, '0')}</span>
            <span className="board-main">
              <strong className="board-name">{s.bar.name}</strong>
              <span className="board-meta">
                {shortDate(s.bar.scheduled_date)} · {s.votes} {s.votes === 1 ? 'voto' : 'voti'}
                {s.bar.has_foosball && <> · Biliardino +{settings.foosball_bonus}</>}
              </span>
              <span className="board-cats">
                {CATEGORIES.map((c) => (
                  <span key={c.key} className="mini" title={c.label}>
                    {c.label} <b>{fmtScore(s.categories[c.key]).replace(/0$/, '')}</b>
                  </span>
                ))}
              </span>
            </span>
            <span className="board-score">{fmtScore(s.total)}</span>
          </button>
        );
      })}
    </section>
  );
}
