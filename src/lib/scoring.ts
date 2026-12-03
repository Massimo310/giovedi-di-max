import { CATEGORIES } from './categories';
import type { Bar, BarAgg, Profile, Rating, Role, Settings } from './types';

export interface BarScore {
  bar: Bar;
  categories: Record<string, number | null>; // media pesata per categoria
  base: number | null; // media delle categorie, pesata
  bonus: number;
  total: number | null;
  votes: number;
}

/** Peso di una categoria nel punteggio del bar */
export const categoryWeight = (key: string, s: Settings) => s.category_weights?.[key] ?? 1;

export function weightOf(role: Role | undefined, s: Settings): number {
  if (!role || role === 'ospite' || role === 'ombra') return 0;
  return s.weights[role] ?? (role === 'occasionale' ? 1 : role === 'partecipante' ? 1.5 : 2);
}

/**
 * Per ogni bar e categoria: media pesata dei voti in base al ruolo di chi vota.
 * Nel sito vero lo fa il database (funzione bar_scores), qui serve alla demo.
 */
export function aggregateRatings(ratings: Rating[], profiles: Profile[], s: Settings): BarAgg[] {
  const roleById = new Map(profiles.map((p) => [p.id, p.role]));
  const byBar = new Map<string, Rating[]>();
  for (const r of ratings) byBar.set(r.bar_id, [...(byBar.get(r.bar_id) ?? []), r]);
  return [...byBar].map(([bar_id, rs]) => {
    const categories: Record<string, number> = {};
    for (const c of CATEGORIES) {
      let sum = 0;
      let wsum = 0;
      for (const r of rs) {
        const v = r.scores[c.key];
        const w = weightOf(roleById.get(r.user_id), s);
        if (typeof v === 'number' && w > 0) {
          sum += v * w;
          wsum += w;
        }
      }
      if (wsum > 0) categories[c.key] = sum / wsum;
    }
    return { bar_id, categories, votes: rs.length };
  });
}

/** Punteggio finale = media delle categorie, pesata col peso di ogni categoria, + bonus biliardino */
export function scoreBar(bar: Bar, aggs: BarAgg[], s: Settings): BarScore {
  const agg = aggs.find((a) => a.bar_id === bar.id);
  const categories: Record<string, number | null> = {};
  for (const c of CATEGORIES) categories[c.key] = typeof agg?.categories[c.key] === 'number' ? Number(agg.categories[c.key]) : null;

  let csum = 0;
  let cw = 0;
  for (const c of CATEGORIES) {
    const v = categories[c.key];
    const w = categoryWeight(c.key, s);
    if (v !== null && w > 0) {
      csum += v * w;
      cw += w;
    }
  }
  const base = cw > 0 ? csum / cw : null;
  const bonus = bar.has_foosball ? s.foosball_bonus : 0;
  return { bar, categories, base, bonus, total: base === null ? null : base + bonus, votes: agg?.votes ?? 0 };
}

export const fmtScore = (n: number | null) => (n === null ? '–' : n.toFixed(2));
