import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { CATEGORIES } from '../lib/categories';
import { VOTE_HOUR, canVoteNow, isRateable, isThursday, prettyDate, prettyDeadline, todayISO } from '../lib/dates';
import { fmtScore, scoreBar, weightOf } from '../lib/scoring';
import { MAX_VOTE, ROLE_LABEL, canSchedule, canVote, isAdmin, type Scores } from '../lib/types';
import { moveBar } from '../lib/moveBar';
import { useStore } from '../store';
import MugRating from './MugRating';
import Sticker, { stickerFor, toneFor } from './Sticker';

export default function BarDetail({ barId, onClose }: { barId: string; onClose: () => void }) {
  const { me, bars, ratings, scores: barScores, comments, attendance, profiles, settings, run } = useStore();
  const bar = bars.find((b) => b.id === barId);
  const mine = ratings.find((r) => r.bar_id === barId && r.user_id === me?.id);
  const [scores, setScores] = useState<Scores>(mine?.scores ?? {});
  const [comment, setComment] = useState(mine?.comment ?? '');
  const [saved, setSaved] = useState(false);
  const [edit, setEdit] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!bar || !me) return null;
  const s = scoreBar(bar, barScores, settings);
  const visited = isRateable(bar);
  const open = canVoteNow(bar);
  const voted = s.votes > 0;
  const special = bar.votable === false;
  const admin = isAdmin(me.role);
  const others = ratings.filter((r) => r.bar_id === barId);
  const barComments = comments.filter((c) => c.bar_id === barId);
  const nameOf = (id: string | null) => profiles.find((p) => p.id === id)?.name ?? '—';
  const complete = CATEGORIES.every((c) => scores[c.key]);
  const presentIds = new Set(attendance.filter((a) => a.bar_id === barId).map((a) => a.user_id));
  const amPresent = presentIds.has(me.id);
  // l'appello si fa dal giorno della serata in poi
  const rollCall = admin && !special && !!bar.scheduled_date && bar.scheduled_date <= todayISO();
  const crew = profiles.filter((p) => canVote(p.role));

  const saveVote = async () => {
    if (await run(() => api.saveRating(bar.id, scores, comment.trim()))) setSaved(true);
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal card drawer" role="dialog" aria-modal aria-label={bar.name} onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose} aria-label="Chiudi">✕</button>

        {!edit ? (
          <header className={`detail-head tone-${special ? 'yellow' : toneFor(bar.name)}`}>
            <Sticker kind={special ? 'heart' : stickerFor(bar.name)} size={84} className="detail-st" />
            <div>
              <h2 className="mega">{bar.name}</h2>
              <p className="muted">{prettyDate(bar.scheduled_date)}{bar.address && <> · {bar.address}</>}</p>
              <p className="muted small">Proposto da {nameOf(bar.added_by)}</p>
              <a
                className="btn sm maps-btn"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([bar.name, bar.address].filter(Boolean).join(', '))}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                📍 Apri in Google Maps
              </a>
              <div className="row">
                {special && <span className="chip special">Serata speciale · niente voti</span>}
                {bar.has_foosball && <span className="chip foos">Biliardino +{settings.foosball_bonus.toLocaleString('it-IT')}</span>}
                {visited && <span className="chip">Punteggio {fmtScore(s.total)}</span>}
              </div>
            </div>
          </header>
        ) : (
          <EditBar barId={bar.id} onDone={() => setEdit(false)} />
        )}
        {bar.notes && !edit && <p className="notes">“{bar.notes}”</p>}

        {canSchedule(me.role) && !edit && !voted && (
          <div className="row schedule-row">
            <label className="schedule-label">
              Data
              <input
                type="date"
                className="date-input"
                value={bar.scheduled_date ?? ''}
                onChange={(e) => e.target.value && moveBar(bars, run, bar.id, e.target.value)}
              />
            </label>
            {bar.scheduled_date && !voted && (
              <button className="btn ghost sm" onClick={() => moveBar(bars, run, bar.id, null)}>Rimetti tra i proposti</button>
            )}
          </div>
        )}

        {admin && !edit && (
          <div className="row admin-actions">
            <button className="btn ghost sm" onClick={() => setEdit(true)}>Modifica</button>
            <button className="btn ghost sm" onClick={() => run(() => api.updateBar(bar.id, { has_foosball: !bar.has_foosball }))}>
              {bar.has_foosball ? 'Togli biliardino' : 'Ha il biliardino'}
            </button>
            <button className="btn ghost sm" onClick={() => run(() => api.updateBar(bar.id, { votable: special }))}>
              {special ? 'Rendi votabile' : 'Serata senza voto'}
            </button>
            <button
              className="btn danger sm"
              onClick={() => confirm(`Eliminare ${bar.name} e tutti i suoi voti?`) && run(() => api.deleteBar(bar.id)).then(onClose)}
            >
              Elimina
            </button>
          </div>
        )}

        {visited && (
          <section>
            <h3>Pagella</h3>
            <div className="cats">
              {CATEGORIES.map((c, i) => {
                const v = s.categories[c.key];
                return (
                  <div key={c.key} className="cat" style={{ ['--d' as string]: `${0.1 + i * 0.06}s` }}>
                    <span>{c.label}</span>
                    <span className="bar-track"><span className="bar-fill" style={{ width: `${((v ?? 0) / MAX_VOTE) * 100}%` }} /></span>
                    <strong>{fmtScore(v)}</strong>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {rollCall && !edit && (
          <section className="presence">
            <h3>Chi c'era <span className="muted small">({presentIds.size})</span></h3>
            <p className="muted small">Vota solo chi è spuntato qui.</p>
            <ul className="presence-list">
              {crew.map((p) => (
                <li key={p.id}>
                  <label>
                    <input type="checkbox" checked={presentIds.has(p.id)}
                      onChange={(e) => run(() => api.setPresent(bar.id, p.id, e.target.checked))} />
                    {p.name}
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        {open && canVote(me.role) && !amPresent && !mine && (
          <p className="muted">Vota solo chi era presente: se c'eri, chiedi a un Founder di segnarti.</p>
        )}

        {visited && !open && (
          <p className="muted">Votazioni chiuse: si votava fino a {prettyDeadline(bar)}.</p>
        )}

        {open && canVote(me.role) && (amPresent || mine) && (
          <section className="vote">
            <h3>{mine ? 'Il tuo voto (puoi cambiarlo)' : 'Dai il tuo voto'}</h3>
            <p className="muted small">Puoi votare e cambiare il voto fino a {prettyDeadline(bar)}.</p>
            {CATEGORIES.map((c) => (
              <div key={c.key} className="vote-row">
                <span className="vote-label">
                  {c.label}
                  <small className="muted">{c.description}</small>
                </span>
                <MugRating value={scores[c.key] ?? 0} onChange={(v) => { setScores({ ...scores, [c.key]: v }); setSaved(false); }} />
              </div>
            ))}
            <textarea placeholder="Un commento? (facoltativo, lo leggono tutti)" value={comment} maxLength={1000} rows={4}
              onChange={(e) => { setComment(e.target.value); setSaved(false); }} />
            <p className="muted small comment-count">{comment.length}/1000</p>
            <div className="row">
              <button className="btn primary" disabled={!complete} onClick={saveVote}>
                {complete ? 'Salva voto' : 'Vota tutte le categorie'}
              </button>
              {saved && <span className="ok">Salvato! Cin cin 🍻</span>}
            </div>
            <p className="muted small">Il tuo voto pesa ×{weightOf(me.role, settings)} ({ROLE_LABEL[me.role]}).</p>
          </section>
        )}

        {special && (
          <p className="special-note">Qui non si vota: è una serata speciale, fuori gara. 🍻</p>
        )}
        {!special && !visited && (
          <p className="muted">
            {bar.scheduled_date ? `Si potrà votare da ${prettyDate(bar.scheduled_date)} alle ${VOTE_HOUR}.` : 'È tra i bar proposti: si vota dopo la serata, quando avrà una data.'}
          </p>
        )}

        {visited && me?.role === 'admin' && others.length > 0 && (
          <section>
            <h3>Chi ha votato</h3>
            <ul className="voters">
              {others.map((r) => {
                const p = profiles.find((x) => x.id === r.user_id);
                const avg = Object.values(r.scores).reduce((a, b) => a + b, 0) / (Object.values(r.scores).length || 1);
                return (
                  <li key={r.user_id}>
                    <strong>{p?.name ?? '—'}</strong>
                    {p && <span className={`badge role-${p.role}`}>{ROLE_LABEL[p.role]}</span>}
                    <span className="muted">{avg.toFixed(1)}</span>
                    {r.comment && <em className="comment">“{r.comment}”</em>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {visited && me?.role !== 'admin' && barComments.length > 0 && (
          <section>
            <h3>Commenti</h3>
            <ul className="voters">
              {barComments.map((c) => {
                const p = profiles.find((x) => x.id === c.user_id);
                return (
                  <li key={c.user_id}>
                    <strong>{p?.name ?? '—'}</strong>
                    {p && <span className={`badge role-${p.role}`}>{ROLE_LABEL[p.role]}</span>}
                    <em className="comment">“{c.comment}”</em>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function EditBar({ barId, onDone }: { barId: string; onDone: () => void }) {
  const { bars, run } = useStore();
  const bar = bars.find((b) => b.id === barId)!;
  const [name, setName] = useState(bar.name);
  const [address, setAddress] = useState(bar.address);
  const [notes, setNotes] = useState(bar.notes);
  const [date, setDate] = useState(bar.scheduled_date ?? '');
  const clash = date && bars.find((b) => b.id !== barId && b.scheduled_date === date);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(() => api.updateBar(barId, { name: name.trim(), address: address.trim(), notes: notes.trim(), scheduled_date: date || null }));
    if (ok) onDone();
  };

  return (
    <form className="form" onSubmit={save}>
      <h2>Modifica bar</h2>
      <label>Nome<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
      <label>Indirizzo<input value={address} onChange={(e) => setAddress(e.target.value)} /></label>
      <label>Note<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} /></label>
      <label>
        Data
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {date && !isThursday(date) && <p className="warn">Attenzione: non è un giovedì.</p>}
      {clash && <p className="warn">Quel giorno c'è già {clash.name}.</p>}
      <div className="row">
        <button className="btn primary">Salva</button>
        <button type="button" className="btn ghost" onClick={onDone}>Annulla</button>
      </div>
    </form>
  );
}
