import { CATEGORIES } from '../lib/categories';
import { MAX_VOTE, ROLE_LABEL, type Role } from '../lib/types';
import { useStore } from '../store';
import { categoryWeight } from '../lib/scoring';
import Sticker, { type StickerKind } from './Sticker';
import { PixelSteps } from './Fx';

const CAT_STICKER: Record<string, StickerKind> = { prezzo: 'smile', location: 'cap', intrattenimento: 'ball', mood: 'spark', personale: 'heart', birra: 'mug' };

// Pagina "Come si vota": spiega categorie, scala, pesi e bonus
export default function HowToVote() {
  const { settings } = useStore();
  const weightRoles: Exclude<Role, 'ospite' | 'ombra'>[] = ['cofounder', 'fedelissimo', 'partecipante', 'occasionale'];

  return (
    <>
      <section className="band sec-peri page-hero howto-intro">
        <PixelSteps className="ps-hero blue" />
        <div className="wrap">
        <h2 className="mega blue page-title">
          Come si vota
          <Sticker kind="spark" size={78} className="st st-how" drag />
        </h2>
        <p>
          Dopo ogni giovedì, chi c’era dà un voto da <strong>1 a {MAX_VOTE} boccali</strong> a ciascuna delle{' '}
          {CATEGORIES.length} categorie qui sotto. Si vota dalle 20 della sera stessa, solo se un Founder ti ha segnato tra i presenti, e il voto si può dare o cambiare fino alle 20 del giovedì dopo.
        </p>
        <ul className="scale">
          <li><span className="scale-n low">1–3</span> da evitare</li>
          <li><span className="scale-n mid">4–6</span> nella media</li>
          <li><span className="scale-n good">7–8</span> bello, ci torno</li>
          <li><span className="scale-n top">9–10</span> leggendario</li>
        </ul>
        </div>
      </section>

      <section className="band sec-green">
      <div className="wrap howto-grid">
        {CATEGORIES.map((c, i) => (
          <section key={c.key} className="card howto-cat" style={{ ['--rot' as string]: `${[-1.5, 1, -0.5, 1.5, -1, 0.8][i % 6]}deg` }}>
            <div className="howto-cat-head">
              <Sticker kind={CAT_STICKER[c.key] ?? 'mug'} size={46} />
              <h3>{c.label}</h3>
              {categoryWeight(c.key, settings) !== 1 && <span className="chip">Pesa ×{categoryWeight(c.key, settings)}</span>}
            </div>
            <p>{c.description}</p>
            <p className="howto-label">A cosa fare caso</p>
            <ul className="howto-list">
              {c.lookFor.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <div className="howto-range">
              <div><span className="scale-n low">1</span> {c.low}</div>
              <div><span className="scale-n top">10</span> {c.high}</div>
            </div>
          </section>
        ))}
      </div>
      </section>

      <section className="band sec-cream">
      <div className="wrap howto-calc">
        <h2 className="mega">Come si calcola il punteggio</h2>
        <ol className="howto-steps">
          <li>Per ogni categoria si fa la <strong>media dei voti</strong>, pesata in base al ruolo di chi vota.</li>
          <li>Il <strong>punteggio del bar</strong> è la media delle {CATEGORIES.length} categorie, pesata: una categoria che pesa ×2 conta il doppio.</li>
          <li>
            Se il bar ha il <strong>biliardino</strong>, prende <strong>+{settings.foosball_bonus.toLocaleString('it-IT')}</strong> punti bonus.
            Il biliardino lo segnano i Founders.
          </li>
        </ol>
        <p className="howto-label">Quanto pesa il voto</p>
        <ul className="weights-list">
          {weightRoles.map((r) => (
            <li key={r}>
              <span className={`badge role-${r}`}>{r === 'cofounder' ? 'Founders' : ROLE_LABEL[r]}</span>
              <strong>×{settings.weights[r] ?? 2}</strong>
            </li>
          ))}
          {(['ombra', 'ospite'] as const).map((r) => (
            <li key={r}>
              <span className={`badge role-${r}`}>{ROLE_LABEL[r]}</span>
              <span className="muted">guarda e basta</span>
            </li>
          ))}
        </ul>
      </div>
      </section>

      <section className="band sec-yellow howto-special">
      <div className="wrap">
      <Sticker kind="heart" size={90} className="st st-special" drag />
        <h2 className="mega">Serate speciali</h2>
        <p>
          Alcune serate non si votano: sono <strong>fuori gara</strong>.
          Nel calendario le riconosci perché sono dorate.
        </p>
      </div>
      </section>
    </>
  );
}
