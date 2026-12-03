export type Role = 'admin' | 'cofounder' | 'fedelissimo' | 'partecipante' | 'occasionale' | 'ombra' | 'ospite';

/** Ordine dei ruoli, dal più alto al più basso */
export const ROLES: Role[] = ['admin', 'cofounder', 'fedelissimo', 'partecipante', 'occasionale', 'ombra', 'ospite'];

export interface Profile {
  id: string;
  name: string;
  role: Role;
  username?: string | null;
}

export interface Bar {
  id: string;
  name: string;
  address: string;
  notes: string;
  added_by: string | null;
  scheduled_date: string | null; // YYYY-MM-DD
  has_foosball: boolean;
  /** false = serata speciale: niente voti, niente classifica */
  votable: boolean;
  created_at: string;
}

export type Scores = Record<string, number>; // categoria -> 1..10

/** Presenza a una serata: chi c'era può votare */
export interface Attendance {
  bar_id: string;
  user_id: string;
}

export interface Rating {
  bar_id: string;
  user_id: string;
  scores: Scores;
  comment: string;
  updated_at: string;
}

/** Punteggio di un bar per categoria, già pesato per ruolo: i voti singoli restano privati */
export interface BarAgg {
  bar_id: string;
  categories: Record<string, number>;
  votes: number;
}

/** Commento di un voto: lo leggono tutti, il voto no */
export interface BarComment {
  bar_id: string;
  user_id: string;
  comment: string;
  updated_at: string;
}

export interface Settings {
  weights: Record<Exclude<Role, 'ospite' | 'ombra'>, number>;
  foosball_bonus: number;
  /** Peso di ogni categoria nel punteggio del bar (chiave categoria; manca = 1) */
  category_weights?: Record<string, number>;
}

export interface NewBar {
  name: string;
  address: string;
  notes: string;
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Founder',
  cofounder: 'Founder',
  fedelissimo: 'Fedelissimo',
  partecipante: 'Partecipante',
  occasionale: 'Occasionale',
  ombra: 'Fedelissimo ombra',
  ospite: 'Ospite',
};

export const ROLE_DESC: Record<Role, string> = {
  admin: 'Il nucleo storico: gestisce calendario, bar e compagnia, voto pieno',
  cofounder: 'Il nucleo storico: gestisce calendario, bar e compagnia, voto pieno',
  fedelissimo: 'Viene spesso: il suo voto pesa di più',
  partecipante: 'Viene abbastanza spesso: voto con peso intermedio',
  occasionale: 'Viene ogni tanto: voto con peso ridotto',
  ombra: 'C’è sempre, ma non vota: guarda classifica e calendario',
  ospite: 'Può solo guardare classifica e calendario',
};

/** Guardano e basta: ospiti e fedelissimi ombra (i fidanzati) */
export const isWatcher = (r: Role) => r === 'ospite' || r === 'ombra';
export const canVote = (r: Role) => !isWatcher(r);
export const canAddBar = (r: Role) => !isWatcher(r);
/** Chi gestisce tutto (bar, compagnia, pesi): i Founders (admin = Max, cofounder = gli altri) */
export const isAdmin = (r: Role) => r === 'admin' || r === 'cofounder';
/** Chi mette i bar in calendario e ne cambia le date: i Founders */
export const canSchedule = (r: Role) => r === 'admin' || r === 'cofounder';

/** Scala dei voti: da 1 a MAX_VOTE boccali */
export const MAX_VOTE = 10;

export interface NewUser {
  name: string;
  username: string;
  password: string;
  role: Role;
}
