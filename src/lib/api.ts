import type { Attendance, Bar, BarAgg, BarComment, NewBar, NewUser, Profile, Rating, Role, Scores, Settings } from './types';
import { createDemoApi } from './demoApi';
import { createSupabaseApi } from './supabaseApi';

export interface Api {
  mode: 'demo' | 'supabase';
  // sessione
  currentUser(): Promise<Profile | null>;
  onAuthChange(cb: () => void): () => void;
  /** login = nome utente oppure email */
  signIn(login: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  changeMyPassword(password: string): Promise<void>;
  /** solo demo: entra come uno degli utenti finti */
  demoLogin?(userId: string): Promise<void>;
  demoReset?(): Promise<void>;
  // dati
  listProfiles(): Promise<Profile[]>;
  setRole(userId: string, role: Role): Promise<void>;
  // gestione compagnia (solo fondatore)
  createUser(u: NewUser): Promise<void>;
  resetUserPassword(userId: string, password: string): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  listBars(): Promise<Bar[]>;
  /** senza data il bar resta tra i proposti */
  addBar(input: NewBar, scheduled_date: string | null): Promise<Bar>;
  updateBar(id: string, patch: Partial<Omit<Bar, 'id'>>): Promise<void>;
  deleteBar(id: string): Promise<void>;
  /** i voti singoli: Max li vede tutti, gli altri solo i propri */
  listRatings(): Promise<Rating[]>;
  /** punteggio di ogni bar per categoria, senza i voti singoli */
  listScores(): Promise<BarAgg[]>;
  /** i commenti dei voti, con il nome di chi li ha scritti: li leggono tutti */
  listComments(): Promise<BarComment[]>;
  saveRating(barId: string, scores: Scores, comment: string): Promise<void>;
  // presenze: le segnano i Founders
  listAttendance(): Promise<Attendance[]>;
  setPresent(barId: string, userId: string, present: boolean): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
}

export const DEFAULT_SETTINGS: Settings = {
  weights: { admin: 2, cofounder: 2, fedelissimo: 2, partecipante: 1.5, occasionale: 1 },
  foosball_bonus: 1,
  category_weights: {},
};

/** Gli amici entrano con un nome utente: dietro le quinte diventa questa email finta */
export const LOGIN_DOMAIN = 'giovedi-di-max.example.com';
export const loginToEmail = (login: string) => {
  const l = login.trim().toLowerCase();
  return l.includes('@') ? l : `${l}@${LOGIN_DOMAIN}`;
};
export const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const api: Api = url && key ? createSupabaseApi(url, key) : createDemoApi();
