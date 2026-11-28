import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { fromISO, isRateable, isVisited, pad, prettyDate, shortDate, toISO, todayISO } from '../lib/dates';
import { fmtScore, scoreBar } from '../lib/scoring';
import { useStore } from '../store';
import Beer from './Beer';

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
  const { bars, ratings, profiles, settings } = useStore();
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

  const move = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));
  const nameSize = (name: string) => `clamp(3rem, ${Math.min(16, 140 / Math.max(name.length, 6))}vw, 12.5rem)`;

  return (
    <>
      {next && (
        <section
          className={`hero ${next.votable === false ? 'is-special' : ''}`}
          onClick={() => onOpen(next.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpen(next.id)}
        >
          <Beer level={0.13} foam={56} density={1.2} pour />
          <div className="hero-inner">
            <div className="hero-top">
              <span className="eyebrow">{next.scheduled_date === today ? 'STASERA' : 'PROSSIMO GIOVEDÌ'}</span>
              <span className="eyebrow">{prettyDate(next.scheduled_date)}</span>
            </div>
            <h2 className="hero-name" style={{ fontSize: nameSize(next.name) }}>
              {next.name.split(' ').map((w, i) => (
                <span key={i} className="word" style={{ ['--d' as string]: `${0.35 + i * 0.08}s` }}><span>{w}</span></span>
              ))}
            </h2>
            <div className="hero-bottom">
              <Countdown iso={next.scheduled_date!} />
              <div className="hero-chips">
                {next.votable === false && <span className="chip special">Serata speciale</span>}
                {next.has_foosball && <span className="chip foos">Biliardino</span>}
                {next.address && <span className="chip">{next.address}</span>}
                <span className="hero-arrow" aria-hidden>↗</span>
              </div>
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
          <h2>
            {monthFmt.format(cursor)} <em>{yearFmt.format(cursor)}</em>
          </h2>
          <div className="row nowrap">
            <button className="btn round" onClick={() => move(-1)} aria-label="Mese precedente">←</button>
            <button className="btn round" onClick={() => move(1)} aria-label="Mese successivo">→</button>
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
              <div key={iso} className={`cal-cell ${out ? 'out' : ''} ${thu ? 'thu' : ''} ${iso === today ? 'today' : ''}`}>
                <span className="cal-day">{d.getDate()}</span>
                {items.map((b) => {
                  const s = scoreBar(b, ratings, profiles, settings);
                  return (
                    <button key={b.id} className={`cal-bar ${b.votable === false ? 'special' : isVisited(b) ? 'past' : ''}`} onClick={() => onOpen(b.id)} title={b.name}>
                      <span className="cal-bar-name">{b.name}</span>
                      {isRateable(b) && s.total !== null && <span className="cal-bar-score">{fmtScore(s.total)}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {unscheduled.length > 0 && (
        <section className="card">
          <h3>Da programmare</h3>
          <ul className="plain">
            {unscheduled.map((b) => (
              <li key={b.id}><button className="link" onClick={() => onOpen(b.id)}>{b.name}</button></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
