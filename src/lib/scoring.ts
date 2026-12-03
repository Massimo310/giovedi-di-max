import { CATEGORIES } from './categories';
import type { Bar, Profile, Rating, Role, Settings } from './types';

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
 * Per ogni categoria: media pesata dei voti in base al ruolo di chi vota.
 * Punteggio finale = media delle categorie, pesata col peso di ogni categoria,
 * + bonus biliardino (se presente).
 */
export function scoreBar(bar: Bar, ratings: Rating[], profiles: Profile[], s: Settings): BarScore {
  const roleById = new Map(profiles.map((p) => [p.id, p.role]));
  const mine = ratings.filter((r) => r.bar_id === bar.id);
  const categories: Record<string, number | null> = {};

  for (const c of CATEGORIES) {
    let sum = 0;
    let wsum = 0;
    for (const r of mine) {
      const v = r.scores[c.key];
      const w = weightOf(roleById.get(r.user_id), s);
      if (typeof v === 'number' && w > 0) {
        sum += v * w;
        wsum += w;
      }
    }
    categories[c.key] = wsum > 0 ? sum / wsum : null;
  }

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
  return { bar, categories, base, bonus, total: base === null ? null : base + bonus, votes: mine.length };
}

export const fmtScore = (n: number | null) => (n === null ? '–' : n.toFixed(2));
