import type { Bar } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayISO = () => toISO(new Date());

export const isThursday = (iso: string) => fromISO(iso).getDay() === 4;

/** Primo giovedì >= data indicata */
export function thursdayOnOrAfter(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + ((4 - r.getDay() + 7) % 7));
  return r;
}

/** Il primo giovedì del nuovo giro di bar (dopo la chiusura del Bar Bruto) */
export const START_DATE = '2026-12-03';

/**
 * Programmazione automatica: il nuovo bar va nel primo giovedì libero
 * a partire da oggi (o dal 3 dicembre, se è prima).
 */
export function nextFreeThursday(bars: Bar[], from = new Date()): string {
  const taken = new Set(bars.map((b) => b.scheduled_date).filter(Boolean));
  const start = fromISO(START_DATE);
  let d = thursdayOnOrAfter(from < start ? start : from);
  while (taken.has(toISO(d))) d.setDate(d.getDate() + 7);
  return toISO(d);
}

const fmt = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtShort = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
export const prettyDate = (iso: string | null) => (iso ? fmt.format(fromISO(iso)) : 'Da programmare');
export const shortDate = (iso: string | null) => (iso ? fmtShort.format(fromISO(iso)) : '—');

/** La serata è oggi o nel passato */
export const isVisited = (b: Bar) => !!b.scheduled_date && b.scheduled_date <= todayISO();

/** Ora da cui si vota, il giorno della serata */
export const VOTE_HOUR = 20;

/** La serata è cominciata: dalle 20 del giorno del bar in poi */
export const isVoteOpen = (b: Bar, now = new Date()) => {
  if (!b.scheduled_date) return false;
  const open = fromISO(b.scheduled_date);
  open.setHours(VOTE_HOUR, 0, 0, 0);
  return now >= open;
};

/** Il bar è in gara: la serata è cominciata e non è una serata speciale senza voto */
export const isRateable = (b: Bar) => b.votable !== false && isVoteOpen(b);

/** Fine del voto: le 20 del giovedì dopo la serata */
export const voteDeadline = (b: Bar) => {
  if (!b.scheduled_date) return null;
  const end = fromISO(b.scheduled_date);
  end.setDate(end.getDate() + 7);
  end.setHours(VOTE_HOUR, 0, 0, 0);
  return end;
};

/** Si può votare o cambiare il voto adesso */
export const canVoteNow = (b: Bar, now = new Date()) => isRateable(b) && now < voteDeadline(b)!;

export const prettyDeadline = (b: Bar) => {
  const d = voteDeadline(b);
  return d ? `${fmt.format(d)} alle ${VOTE_HOUR}` : '';
};
