import { CATEGORIES } from '../lib/categories';
import { isRateable, shortDate } from '../lib/dates';
import { fmtScore, scoreBar } from '../lib/scoring';
import { MAX_VOTE } from '../lib/types';
import { useStore } from '../store';
import Sticker, { stickerFor } from './Sticker';
import { PixelSteps, PixelTrail } from './Fx';

export default function Leaderboard({ onOpen }: { onOpen: (id: string) => void }) {
  const { bars, scores, settings } = useStore();
  // In classifica ci va ogni bar votato o già visitato: la data non serve
  const scored = bars
    .filter((b) => b.votable !== false)
    .map((b) => scoreBar(b, scores, settings))
    .filter((s) => s.votes > 0 || isRateable(s.bar))
    .sort((a, b) => (b.total ?? -1) - (a.total ?? -1));

  const head = (
    <section className="band sec-green page-hero">
      <PixelTrail color="#1f8a48" />
      <PixelSteps className="ps-hero" />
      <div className="wrap">
        <h2 className="mega neon page-title">
          Classifica
          <Sticker kind="spark" size={80} className="st st-board-a" drag />
          <Sticker kind="mug" size={92} className="st st-board-b" drag />
        </h2>
        <p className="page-sub">
          Media pesata per ruolo (Founders ×{settings.weights.cofounder ?? 2}, Fedelissimi ×{settings.weights.fedelissimo}, Partecipanti ×{settings.weights.partecipante ?? 1.5}, Occasionali ×{settings.weights.occasionale})
          {settings.foosball_bonus > 0 && <> · Biliardino +{settings.foosball_bonus.toLocaleString('it-IT')}</>}
        </p>
      </div>
    </section>
  );

  if (!scored.length)
    return (
      <>
        {head}
        <section className="band sec-peri">
          <div className="wrap empty">
            <Sticker kind="mug" size={120} />
            <p className="empty-text">Nessun bar ancora visitato. La classifica si riempie dopo il primo giovedì!</p>
          </div>
        </section>
      </>
    );

  return (
    <>
      {head}
      <section className="band sec-peri">
        <div className="wrap board">
          {scored.map((s, i) => {
            const lvl = Math.max(0, Math.min(1, (s.total ?? 0) / (MAX_VOTE + settings.foosball_bonus)));
            return (
              <button
                key={s.bar.id}
                className={`board-row ${i === 0 ? 'top1' : ''}`}
                style={{ ['--lvl' as string]: lvl, ['--d' as string]: `${i * 0.07}s`, ['--rot' as string]: `${i % 2 ? 0.6 : -0.6}deg` }}
                onClick={() => onOpen(s.bar.id)}
              >
                <span className="rank">{i + 1}</span>
                <span className="board-main">
                  <strong className="board-name">{s.bar.name}</strong>
                  <span className="board-meta">
                    {shortDate(s.bar.scheduled_date)} · {s.votes} {s.votes === 1 ? 'voto' : 'voti'}
                    {s.bar.has_foosball && <> · Biliardino +{settings.foosball_bonus.toLocaleString('it-IT')}</>}
                  </span>
                  <span className="level" aria-hidden><span /></span>
                  <span className="board-cats">
                    {CATEGORIES.map((c) => (
                      <span key={c.key} className="mini" title={c.label}>
                        {c.label} <b>{fmtScore(s.categories[c.key]).replace(/0$/, '')}</b>
                      </span>
                    ))}
                  </span>
                </span>
                <span className="board-score">{fmtScore(s.total)}</span>
                {i === 0 && <Sticker kind={stickerFor(s.bar.name)} size={70} className="st st-top1" />}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
