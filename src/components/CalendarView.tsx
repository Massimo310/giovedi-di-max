import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { START_DATE, nextFreeThursday, thursdayOnOrAfter, fromISO, isRateable, isVisited, pad, prettyDate, toISO, todayISO } from '../lib/dates';
import { fmtScore, scoreBar } from '../lib/scoring';
import { useStore } from '../store';
import { canAddBar, canSchedule, type Bar } from '../lib/types';
import { moveBar } from '../lib/moveBar';
import Sticker, { stickerFor } from './Sticker';
import { InlineMug, PixelSteps, PixelTrail } from './Fx';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const monthFmt = new Intl.DateTimeFormat('it-IT', { month: 'long' });
const yearFmt = new Intl.DateTimeFormat('it-IT', { year: 'numeric' });

/** Ora a cui parte la serata, per il conto alla rovescia */
const START_HOUR = 21;
/** bersaglio del trascinamento: la sezione dei proposti (toglie la data) */
const UNSCHEDULE = 'proposti';
/** bar visibili per gruppo prima di «Vedi tutti» */
const PREVIEW = 3;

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
  const { me, bars, scores, profiles, settings, run } = useStore();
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
  const proposed = bars.filter((b) => !b.scheduled_date).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const nameOf = (id: string | null) => profiles.find((p) => p.id === id)?.name ?? '—';
  // in calendario: prima i prossimi (dal più vicino), poi quelli già fatti (dal più recente)
  const scheduled = [
    ...bars.filter((b) => b.scheduled_date && b.scheduled_date >= today).sort((a, b) => a.scheduled_date!.localeCompare(b.scheduled_date!)),
    ...bars.filter((b) => b.scheduled_date && b.scheduled_date < today).sort((a, b) => b.scheduled_date!.localeCompare(a.scheduled_date!)),
  ];
  const [showAll, setShowAll] = useState(false);
  const hidden = Math.max(0, proposed.length - PREVIEW) + Math.max(0, scheduled.length - PREVIEW);
  const launch = !bars.some((b) => b.scheduled_date && b.scheduled_date < today);
  // il giovedì in arrivo (oggi, se è giovedì): la home parla solo di quello
  const thisThu = (() => {
    const t = toISO(thursdayOnOrAfter(new Date()));
    return t < START_DATE ? START_DATE : t;
  })();
  const next = upcoming.find((b) => b.scheduled_date === thisThu);
  const later = upcoming.find((b) => b.scheduled_date! > thisThu);
  const freeDate = thisThu;
  const mayAdd = !!me && canAddBar(me.role);

  const move = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  // ----- trascina un bar su un altro giorno (Founders) -----
  const canDrag = !!me && canSchedule(me.role);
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
      target = el?.closest<HTMLElement>('[data-iso]')?.dataset.iso ?? (el?.closest('[data-unschedule]') ? UNSCHEDULE : null);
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
        if (target) moveBar(bars, run, id, target === UNSCHEDULE ? null : target);
      }
    };
    document.body.classList.add('dragging');
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };
  const nameSize = (name: string) => `clamp(3.4rem, ${Math.min(15, 150 / Math.max(name.length + 3, 7))}vw, 12rem)`;
  /** Nome del bar con la finestrella di birra incastrata dopo la prima parola */
  const heroWords = (name: string) => {
    const w = name.split(' ');
    const cut = w.length > 1 ? 1 : w.length;
    return (
      <>
        {w.slice(0, cut).join(' ')} <InlineMug /> {w.slice(cut).join(' ')}
      </>
    );
  };

  const card = (b: Bar) => {
    const past = isVisited(b);
    return (
      <li key={b.id} className={`card proposed-card ${b.scheduled_date ? 'is-set' : ''} ${past ? 'is-past' : ''} ${drag?.id === b.id ? 'lifted' : ''}`}>
        {b.scheduled_date && <span className={`chip ${past ? '' : 'foos'}`}>{past ? 'Fatto · ' : ''}{prettyDate(b.scheduled_date)}</span>}
        <button
          className={`proposed-name ${canDrag ? 'can-drag' : ''}`}
          onPointerDown={(e) => startDrag(e, b.id, b.name)}
          onClick={() => !justDragged.current && onOpen(b.id)}
          title={canDrag ? `${b.name} · trascinalo su un giorno` : b.name}
        >
          {b.name}
        </button>
        {b.address && <p className="muted small">{b.address}</p>}
        {b.notes && <p className="proposed-notes">“{b.notes}”</p>}
        <p className="muted small">Proposto da {nameOf(b.added_by)}</p>
        {canDrag && !past && (
          <div className="row proposed-actions">
            {!b.scheduled_date ? (
              <button className="btn primary sm" onClick={() => moveBar(bars, run, b.id, nextFreeThursday(bars))}>
                Metti {prettyDate(nextFreeThursday(bars))}
              </button>
            ) : (
              !scores.some((x) => x.bar_id === b.id && x.votes > 0) && (
                <button className="btn ghost sm" onClick={() => moveBar(bars, run, b.id, null)}>Togli la data</button>
              )
            )}
            <input
              type="date"
              className="date-input"
              aria-label={`Data di ${b.name}`}
              value={b.scheduled_date ?? ''}
              onChange={(e) => e.target.value && moveBar(bars, run, b.id, e.target.value)}
            />
          </div>
        )}
      </li>
    );
  };

  return (
    <>
      {next ? (
        <section className={`band sec-green hero ${next.votable === false ? 'is-special' : ''}`}>
          <PixelTrail color="#1f8a48" />
          <PixelSteps className="ps-hero" />
          <div className="wrap hero-wrap">
            <p className="kicker">
              <span className="dot" /> {next.scheduled_date === today ? 'STASERA' : 'PROSSIMO GIOVEDÌ'} · {prettyDate(next.scheduled_date)}
            </p>
            <h2 className="mega neon hero-title" style={{ fontSize: nameSize(next.name) }}>
              <button className="hero-name" onClick={() => onOpen(next.id)}>
                {heroWords(next.name)}
              </button>
              <Sticker kind="smile" size={92} className="st st-hero-a" drag />
              <Sticker kind={next.votable === false ? 'heart' : stickerFor(next.name)} size={86} className="st st-hero-b" drag />
            </h2>
            {(next.address || next.notes) && <p className="hero-sub">{next.address || next.notes}</p>}
            <Countdown iso={next.scheduled_date!} />
            <div className="hero-cta">
              <button className="btn split" onClick={() => onOpen(next.id)}>
                <span>Scheda del bar</span><i aria-hidden>▶</i>
              </button>
              {next.votable === false && <span className="chip special">Serata speciale</span>}
              {next.has_foosball && <span className="chip foos">Biliardino</span>}
            </div>
          </div>
        </section>
      ) : (
        <section className="band sec-green hero hero-empty hero-alarm">
          <PixelTrail color="#1f8a48" />
          <PixelSteps className="ps-hero" />
          <div className="wrap hero-wrap">
            <p className="kicker alarm">
              <span className="dot" /> ALLARME · {launch ? `SI PARTE ${prettyDate(freeDate).toUpperCase()}` : `PROSSIMO GIOVEDÌ · ${prettyDate(freeDate)}`}
            </p>
            <h2 className="mega neon hero-title empty-title">
              Oddio, giovedì <InlineMug /> <span className="nowrap-line">è vuoto!</span>
              <Sticker kind="spark" size={86} className="st st-hero-b" drag />
              <Sticker kind="smile" size={92} className="st st-hero-a" drag />
            </h2>
            <p className="hero-sub">
              {mayAdd ? 'Nessun bar in calendario per giovedì: proponine uno, subito.' : 'Nessun bar ancora per giovedì: Max ci sta lavorando.'}
              {later && <> Poi: {later.name}, {prettyDate(later.scheduled_date)}.</>}
            </p>
            <Countdown iso={freeDate} />
            {mayAdd && (
              <div className="hero-cta">
                <button className="btn primary big" onClick={() => window.dispatchEvent(new Event('open-addbar'))}>
                  <span className="plus" aria-hidden>+</span> Proponi un bar
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {before}

      <section className={`band sec-yellow proposed ${drag && over === UNSCHEDULE ? 'drop' : ''}`} data-unschedule id="proposti">
        <div className="wrap">
          <div className="proposed-head">
            <h2 className="mega proposed-title">
              Bar proposti <span className="proposed-count">{bars.length}</span>
            </h2>
            <p className="proposed-sub">
              {canDrag
                ? 'Dagli una data oppure trascinalo su un giorno del calendario. Per togliere la data a un bar, trascinalo qui.'
                : 'Tutti i bar proposti. La data la decidono i Founders.'}
            </p>
          </div>

          <h3 className="proposed-group">Da mettere in calendario <span>{proposed.length}</span></h3>
          {proposed.length === 0 ? (
            <p className="proposed-empty">Nessun bar in attesa.{mayAdd && <> <button className="link" onClick={() => window.dispatchEvent(new Event('open-addbar'))}>Proponine uno</button>.</>}</p>
          ) : (
            <ul className="proposed-grid">{(showAll ? proposed : proposed.slice(0, PREVIEW)).map(card)}</ul>
          )}

          {scheduled.length > 0 && (
            <>
              <h3 className="proposed-group">In calendario <span>{scheduled.length}</span></h3>
              <ul className="proposed-grid">{(showAll ? scheduled : scheduled.slice(0, PREVIEW)).map(card)}</ul>
            </>
          )}

          {hidden > 0 || showAll ? (
            <div className="proposed-more">
              <button className="btn big" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Mostra meno' : `Vedi tutti i bar (+${hidden})`}
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="band sec-cream">
      <div className="wrap calendar">
        <div className="cal-head">
          <h2 className="mega cal-title">
            {monthFmt.format(cursor)} <span className="cal-year">{yearFmt.format(cursor)}</span>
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
                  const s = scoreBar(b, scores, settings);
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
        {canDrag && <p className="cal-hint">Trascina un bar su un altro giorno per spostarlo: se è occupato, i due bar si scambiano. Trascinalo su «Bar proposti» per togliergli la data.</p>}
      </div>
      </section>

      {drag && (
        <div className="drag-ghost" style={{ transform: `translate3d(${drag.x}px, ${drag.y}px, 0)` }} aria-hidden>
          {drag.name}
        </div>
      )}

    </>
  );
}
