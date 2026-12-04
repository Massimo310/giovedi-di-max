import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { prettyDate } from '../lib/dates';
import { moveBar as move } from '../lib/moveBar';
import { ROLE_LABEL, type Settings } from '../lib/types';
import { CATEGORIES } from '../lib/categories';
import Crew from './Crew';
import { useStore } from '../store';

export default function AdminPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const { bars, settings, run } = useStore();
  const [draft, setDraft] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  useEffect(() => setDraft(settings), [settings]);
  // Bonus biliardino come testo: si può scrivere 0,5 (o 0.5) senza che lo «0,» venga azzerato mentre si digita
  const [bonusText, setBonusText] = useState(String(settings.foosball_bonus).replace('.', ','));
  useEffect(() => setBonusText(String(settings.foosball_bonus).replace('.', ',')), [settings]);
  const setBonus = (t: string) => {
    if (!/^\d*([.,]\d*)?$/.test(t)) return;
    setBonusText(t);
    const n = Number(t.replace(',', '.'));
    setDraft({ ...draft, foosball_bonus: Number.isFinite(n) ? Math.min(5, n) : 0 });
    setSaved(false);
  };

  const sorted = [...bars].sort((a, b) => (a.scheduled_date ?? '9999').localeCompare(b.scheduled_date ?? '9999'));

  const moveBar = (id: string, date: string | null) => move(bars, run, id, date);
  // Founders: un solo peso, che vale per Max (admin) e per gli altri (cofounder)
  const setW = (k: keyof Settings['weights'], v: number) => { setDraft({ ...draft, weights: { ...draft.weights, [k]: v, ...(k === 'cofounder' ? { admin: v } : {}) } }); setSaved(false); };

  return (
    <div className="admin">
      <section className="card">
        <h2>Peso dei voti</h2>
        <p className="muted">Quanto conta il voto di ciascun gruppo nella media.</p>
        <div className="weights">
          {(['cofounder', 'fedelissimo', 'partecipante', 'occasionale'] as const).map((r) => (
            <label key={r}>
              {r === 'cofounder' ? 'Founders' : ROLE_LABEL[r]}
              <input type="number" min={0} max={10} step={0.5} value={draft.weights[r] ?? 2} onChange={(e) => setW(r, Number(e.target.value))} />
            </label>
          ))}
          <label>
            Bonus biliardino
            <input type="text" inputMode="decimal" placeholder="es. 0,5" value={bonusText}
              onChange={(e) => setBonus(e.target.value)} />
          </label>
        </div>
        <h3>Peso delle categorie</h3>
        <p className="muted">Quanto conta ogni categoria nel punteggio del bar. 1 = normale, 2 = conta il doppio, 0 = non conta.</p>
        <div className="weights">
          {CATEGORIES.map((c) => (
            <label key={c.key}>
              {c.label}
              <input type="number" min={0} max={10} step={0.5} value={draft.category_weights?.[c.key] ?? 1}
                onChange={(e) => { setDraft({ ...draft, category_weights: { ...draft.category_weights, [c.key]: Number(e.target.value) } }); setSaved(false); }} />
            </label>
          ))}
        </div>
        <div className="row">
          <button className="btn primary" onClick={async () => setSaved(await run(() => api.saveSettings(draft)))}>Salva pesi</button>
          {saved && <span className="ok">Salvato</span>}
        </div>
      </section>

      <Crew />

      <section className="card">
        <h2>Calendario dei bar</h2>
        <p className="muted small">Cambia la data direttamente qui. Se il giorno è già occupato, puoi scambiare i due bar.</p>
        <ul className="all-bars">
          {sorted.map((b) => (
            <li key={b.id}>
              <span className="bar-cell">
                <button className="link" onClick={() => onOpen(b.id)}>{b.name}</button>
                <span className="muted small">{prettyDate(b.scheduled_date)}</span>
              </span>
              <input
                type="date"
                className="date-input"
                aria-label={`Data di ${b.name}`}
                value={b.scheduled_date ?? ''}
                onChange={(e) => moveBar(b.id, e.target.value || null)}
              />
              <label className="toggle" title="Biliardino">
                <input type="checkbox" checked={b.has_foosball} onChange={() => run(() => api.updateBar(b.id, { has_foosball: !b.has_foosball }))} />
                Biliardino
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
