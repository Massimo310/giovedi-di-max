import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { isThursday, nextFreeThursday, prettyDate } from '../lib/dates';
import { canAddBar, canSchedule } from '../lib/types';
import { useStore } from '../store';
import Sticker from './Sticker';

export default function AddBar() {
  const { me, bars, run } = useStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const [pick, setPick] = useState('');
  const [now, setNow] = useState(false); // true = metto subito la data
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const go = () => {
      setOpen(true);
      setDone(null);
      setTimeout(() => box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    };
    window.addEventListener('open-addbar', go);
    return () => window.removeEventListener('open-addbar', go);
  }, []);

  if (!me || !canAddBar(me.role)) return null;
  const nextDate = nextFreeThursday(bars);
  const scheduler = canSchedule(me.role);
  const withDate = scheduler && now;
  const date = withDate ? pick || nextDate : null;
  const clash = date ? bars.find((b) => b.scheduled_date === date) : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run(() => api.addBar({ name: name.trim(), address: address.trim(), notes: notes.trim() }, date));
    if (ok) {
      setDone(date ? `${name} è in calendario per ${prettyDate(date)} 🎉` : `${name} è tra i bar proposti 🍻`);
      setName('');
      setAddress('');
      setNotes('');
      setPick('');
      setNow(false);
      setOpen(false);
    }
  };

  return (
    <section className="band sec-peri add-bar" ref={box} id="proponi">
      <div className="wrap">
      {!open ? (
        <div className="add-row">
          <h2 className="mega blue statement">
            Proponi
            <span className="paren">
              <span className="paren-text">Poi gli diamo una data.</span>
            </span>
            un bar
            <Sticker kind="mug" size={96} className="st st-add" drag />
          </h2>
          {done && <p className="ok">{done}</p>}
          <button className="btn primary big" onClick={() => { setOpen(true); setDone(null); }}><span className="plus" aria-hidden>+</span> Proponi bar</button>
        </div>
      ) : (
        <form onSubmit={submit} className="form card add-form">
          <h2>Nuovo bar</h2>
          <label>Nome del bar<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoFocus /></label>
          <label>Indirizzo<input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={120} placeholder="Via, città" /></label>
          <label>Note<textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={400} rows={2} placeholder="Perché ci dovremmo andare?" /></label>
          {scheduler ? (
            <>
              <div className="seg" role="radiogroup" aria-label="Data">
                <button type="button" role="radio" aria-checked={!now} className={!now ? 'on' : ''} onClick={() => setNow(false)}>La metto dopo</button>
                <button type="button" role="radio" aria-checked={now} className={now ? 'on' : ''} onClick={() => setNow(true)}>Metto subito la data</button>
              </div>
              {now ? (
                <>
                  <label>
                    Data
                    <input type="date" value={date ?? ''} onChange={(e) => setPick(e.target.value)} required />
                  </label>
                  {date && !isThursday(date) && <p className="warn">Attenzione: non è un giovedì.</p>}
                  {clash && <p className="warn">Quel giorno c'è già {clash.name}.</p>}
                </>
              ) : (
                <p className="muted small">Finisce tra i bar proposti.</p>
              )}
            </>
          ) : (
            <p className="muted">Finisce tra i bar proposti: poi Max o un co-founder gli danno una data.</p>
          )}
          <div className="row">
            <button className="btn primary">{withDate ? 'Metti in calendario' : 'Proponi'}</button>
            <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Annulla</button>
          </div>
        </form>
      )}
      </div>
    </section>
  );
}
