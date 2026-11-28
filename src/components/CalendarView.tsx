import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fromISO, isRateable, isVisited, pad, prettyDate, shortDate, toISO, todayISO } from '../lib/dates';
import { fmtScore, scoreBar } from '../lib/scoring';
import { useStore } from '../store';
import { isAdmin } from '../lib/types';
import { moveBar } from '../lib/moveBar';
import Glass from './Glass';
import { Beam, BubbleColumn, Cap, Lockup } from './Ornaments';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const monthFmt = new Intl.DateTimeFormat('it-IT', { month: 'long' });
const yearFmt = new Intl.DateTimeFormat('it-IT', { year: 'numeric' });

/** Ora a cui parte la serata, per il conto alla rovescia */
const START_HOUR = 21;

function Countdown({ iso }: { iso: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const target = fromISO(iso);
  target.setHours(START_HOUR, 0, 0, 0);
  const diff = target.getTime() - now;
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  const parts: [string, number][] = [
    ['giorni', Math.floor(s / 86400)],
    ['ore', Math.floor((s % 86400) / 3600)],
    ['min', Math.floor((s % 3600) / 60)],
    ['sec', s % 60],
  ];
  return (
    <div className="countdown" role="timer">
      {parts.map(([u, v]) => (
        <span key={u} className="cd-part">
          <b>{pad(v)}</b>
          <i>{u}</i>
        </span>
      ))}
    </div>
  );
}

export default function CalendarView({ onOpen, before }: { onOpen: (id: string) => void; before?: ReactNode }) {
  const { me, bars, ratings, profiles, settings, run } = useStore();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = todayISO();

  const byDate = useMemo(() => {
    const m = new Map<string, typeof bars>();
    for (const b of bars) if (b.scheduled_date) m.set(b.scheduled_date, [...(m.get(b.scheduled_date) ?? []), b]);
    return m;
  }, [bars]);

  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7; // lunedì = 0
    const start = new Date(first);
    start.setDate(1 - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const upcoming = bars
    .filter((b) => b.scheduled_date && b.scheduled_date >= today)
    .sort((a, b) => a.scheduled_date!.localeCompare(b.scheduled_date!))
    .slice(0, 4);
  const unscheduled = bars.filter((b) => !b.scheduled_date);
  const [next, ...later] = upcoming;

  const move = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  // ----- trascina un bar su un altro giorno (solo Founder) -----
  const canDrag = !!me && isAdmin(me.role);
  const [drag, setDrag] = useState<{ id: string; name: string; x: number; y: number } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const justDragged = useRef(false);

  const startDrag = (e: React.PointerEvent, id: string, name: string) => {
    if (!canDrag || e.button !== 0) return;
    const sx = e.clientX, sy = e.clientY;
    let active = false;
    let target: string | null = null;
    let navTimer = 0;
    let navDir = 0;
    const onMove = (ev: PointerEvent) => {
      if (!active && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      active = true;
      setDrag({ id, name, x: ev.clientX, y: ev.clientY });
      const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      target = el?.closest<HTMLElement>('[data-iso]')?.dataset.iso ?? null;
      setOver(target);
      // tenendo il bar sopra le frecce si cambia mese
      const nav = Number(el?.closest<HTMLElement>('[data-nav]')?.dataset.nav ?? 0);
      if (nav !== navDir) {
        clearInterval(navTimer);
        navDir = nav;
        if (nav) navTimer = window.setInterval(() => move(nav), 700);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      clearInterval(navTimer);
      document.body.classList.remove('dragging');
      setDrag(null);
      setOver(null);
      if (active) {
        justDragged.current = true;
        setTimeout(() => (justDragged.current = false), 50);
        if (target) moveBar(bars, run, id, target);
      }
    };
    document.body.classList.add('dragging');
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };
  const nameSize = (name: string) => `clamp(3.2rem, ${Math.min(13, 125 / Math.max(name.length, 6))}vw, 10rem)`;

  return (
    <>
      {next && (
        <section
          className={`hero dark ${next.votable === false ? 'is-special' : ''}`}
          onClick={() => onOpen(next.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen(next.id)}
        >
          <Lockup
            className="hero-lockup"
            fine={[next.scheduled_date === today ? 'STASERA' : 'PROSSIMO GIOVEDÌ', 'Il Giovedì di Max']}
            title={next.name}
            titleStyle={{ fontSize: nameSize(next.name) }}
            sub={prettyDate(next.scheduled_date)}
          />
          <div className="stage">
            <div className="side">
              <Cap size={74} className="side-cap" />
              <Beam />
              <BubbleColumn />
            </div>
            <Glass tone="dark" className="hero-glass" />
            <div className="side">
              <Cap size={74} className="side-cap" />
              <Beam />
              <BubbleColumn />
            </div>
          </div>
          <svg className="hill" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden>
            <path d="M0 240 V110 C220 30 380 10 500 10 C620 10 780 30 1000 110 V240 Z" fill="url(#fade-up)" filter="url(#stip-mid)" />
          </svg>
          <div className="hero-bottom">
            <Countdown iso={next.scheduled_date!} />
            <div className="hero-chips">
              {next.votable === false && <span className="chip special">Serata speciale</span>}
              {next.has_foosball && <span className="chip foos">Biliardino</span>}
              {next.address && <span className="chip">{next.address}</span>}
            </div>
          </div>
        </section>
      )}

      {before}

      {later.length > 0 && (
        <section className="next-list">
          {later.map((b) => (
            <button key={b.id} className="next-row" onClick={() => onOpen(b.id)}>
              <span className="next-when">{shortDate(b.scheduled_date)}</span>
              <strong>{b.name}</strong>
              <span className="next-tags">
                {b.votable === false && <span className="chip special">Serata speciale</span>}
                {b.has_foosball && <span className="chip foos">Biliardino</span>}
              </span>
              <span className="next-arrow" aria-hidden>→</span>
            </button>
          ))}
        </section>
      )}

      <section className="calendar">
        <div className="cal-head">
          <h2 className="cal-title">
            <span className="script">{monthFmt.format(cursor)}</span> <span className="lk-box">{yearFmt.format(cursor)}</span>
          </h2>
          <div className="row nowrap">
            <button className="btn round" data-nav="-1" onClick={() => move(-1)} aria-label="Mese precedente">←</button>
            <button className="btn round" data-nav="1" onClick={() => move(1)} aria-label="Mese successivo">→</button>
          </div>
        </div>
        <div className="cal-grid">
          {WEEKDAYS.map((w) => (
            <div key={w} className={`cal-wd ${w === 'Gio' ? 'thu' : ''}`}>{w}</div>
          ))}
          {cells.map((d) => {
            const iso = toISO(d);
            const items = byDate.get(iso) ?? [];
            const out = d.getMonth() !== cursor.getMonth();
            const thu = d.getDay() === 4;
            return (
              <div key={iso} data-iso={iso} className={`cal-cell ${out ? 'out' : ''} ${thu ? 'thu' : ''} ${iso === today ? 'today' : ''} ${drag && over === iso ? 'drop' : ''}`}>
                <span className="cal-day">{d.getDate()}</span>
                {items.map((b) => {
                  const s = scoreBar(b, ratings, profiles, settings);
                  return (
                    <button
                      key={b.id}
                      className={`cal-bar ${b.votable === false ? 'special' : isVisited(b) ? 'past' : ''} ${canDrag ? 'can-drag' : ''} ${drag?.id === b.id ? 'lifted' : ''}`}
                      onPointerDown={(e) => startDrag(e, b.id, b.name)}
                      onClick={() => !justDragged.current && onOpen(b.id)}
                      title={canDrag ? `${b.name} · trascinalo per cambiare giorno` : b.name}
                    >
                      <span className="cal-bar-name">{b.name}</span>
                      {isRateable(b) && s.total !== null && <span className="cal-bar-score">{fmtScore(s.total)}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
        {canDrag && <p className="cal-hint">Trascina un bar su un altro giorno per spostarlo. Se il giorno è occupato, i due bar si scambiano.</p>}
      </section>

      {drag && (
        <div className="drag-ghost" style={{ transform: `translate3d(${drag.x}px, ${drag.y}px, 0)` }} aria-hidden>
          {drag.name}
        </div>
      )}

      {unscheduled.length > 0 && (
        <section className="card">
          <h3>Da programmare</h3>
          <ul className="plain">
            {unscheduled.map((b) => (
              <li key={b.id}>
                <button className={`link ${canDrag ? 'can-drag' : ''}`} onPointerDown={(e) => startDrag(e, b.id, b.name)} onClick={() => !justDragged.current && onOpen(b.id)}>
                  {b.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
