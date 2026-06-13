/**
 * dataService.ts — Couche d'accès aux données
 *
 * Priorité : API réelle via proxy backend → JSON local en fallback.
 *
 * Le proxy (`/api/wc/fixtures`) gère l'authentification avec football-data.org
 * côté serveur. La clé API n'est jamais exposée dans le bundle mobile.
 */

import type { EquipeClassement, Match, Stats } from "@/constants/data";
import classementData from "@/data/classement.json";
import matchesData from "@/data/matches.json";

const TOURNOI = {
  totalEquipes: 48,
  totalMatchs: 104,
  totalGroupes: 12,
  dateDebut: "11 juin 2026",
  dateFin: "19 juillet 2026",
};

function getApiBase(): string {
  const domain = process.env["EXPO_PUBLIC_DOMAIN"];
  if (domain) return `https://${domain}/api`;
  return "/api";
}

// ─── Cache matchs ──────────────────────────────────────────────────────────────
let matchesCache: Match[] | null = null;
let matchesCacheAt = 0;
const MATCHES_TTL = 5 * 60 * 1000; // 5 min

async function fetchMatchsFromApi(): Promise<Match[]> {
  const url = `${getApiBase()}/wc/fixtures`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json() as unknown[];
  if (!Array.isArray(data) || data.length === 0) throw new Error("Réponse vide");
  return data as Match[];
}

export async function getMatchs(): Promise<Match[]> {
  try {
    const now = Date.now();
    if (matchesCache && now - matchesCacheAt < MATCHES_TTL) {
      return matchesCache;
    }
    const fresh = await fetchMatchsFromApi();
    matchesCache = fresh;
    matchesCacheAt = now;
    return fresh;
  } catch {
    return matchesCache ?? (matchesData as Match[]);
  }
}

export function invalidateMatchesCache(): void {
  matchesCache = null;
  matchesCacheAt = 0;
}

export async function getClassement(): Promise<EquipeClassement[]> {
  return classementData as EquipeClassement[];
}

export async function getStats(): Promise<Stats> {
  const matchs = await getMatchs();
  const joues = matchs.filter((m) => m.joue);
  return {
    ...TOURNOI,
    matchsJoues: joues.length,
    butsMarques: joues.reduce(
      (acc, m) => acc + (m.scoreDomicile ?? 0) + (m.scoreExterieur ?? 0),
      0
    ),
  };
}

/**
 * Matchs à venir : ni terminés, ni en cours.
 */
export async function getMatchsAVenir(): Promise<Match[]> {
  const matchs = await getMatchs();
  return matchs.filter((m) => !m.joue && !m.enCours);
}

/**
 * Résultats : matchs terminés ET matchs en cours (live).
 */
export async function getResultats(): Promise<Match[]> {
  const matchs = await getMatchs();
  return matchs.filter((m) => m.joue || m.enCours);
}

export async function getMatchDetail(id: string): Promise<Match> {
  try {
    const url = `${getApiBase()}/wc/fixtures/${id}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json() as Match;
  } catch {
    const all = matchesData as Match[];
    const found = all.find((m) => m.id === id);
    if (found) return found;
    throw new Error(`Match ${id} introuvable`);
  }
}

let standingsCache: Record<string, EquipeClassement[]> | null = null;
let standingsCacheAt = 0;
const STANDINGS_TTL = 5 * 60 * 1000; // 5 min

async function fetchStandingsFromApi(): Promise<Record<string, EquipeClassement[]>> {
  const url = `${getApiBase()}/wc/standings`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json() as Record<string, EquipeClassement[]>;
  if (!data || typeof data !== "object" || Object.keys(data).length === 0) {
    throw new Error("Classement vide");
  }
  return data;
}

export async function getClassementGroupe(groupe: string): Promise<EquipeClassement[]> {
  try {
    const now = Date.now();
    if (!standingsCache || now - standingsCacheAt > STANDINGS_TTL) {
      standingsCache = await fetchStandingsFromApi();
      standingsCacheAt = now;
    }
    return standingsCache[groupe] ?? [];
  } catch {
    const data = classementData as EquipeClassement[];
    return data
      .filter((e) => e.groupe === groupe)
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        const diffA = a.buts - a.butsEncaisses;
        const diffB = b.buts - b.butsEncaisses;
        if (diffB !== diffA) return diffB - diffA;
        return b.buts - a.buts;
      });
  }
}

export function invalidateStandingsCache(): void {
  standingsCache = null;
  standingsCacheAt = 0;
}

export interface NewsItem {
  titre: string;
  source: string;
  url: string;
  date: string;
  dateISO: string;
}

let newsCache: NewsItem[] | null = null;
let newsCacheAt = 0;
const NEWS_TTL = 10 * 60 * 1000; // 10 min

export async function getNews(): Promise<NewsItem[]> {
  try {
    const now = Date.now();
    if (newsCache && now - newsCacheAt < NEWS_TTL) return newsCache;
    const url = `${getApiBase()}/wc/news`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json() as NewsItem[];
    if (!Array.isArray(data) || data.length === 0) throw new Error("Vide");
    newsCache = data;
    newsCacheAt = now;
    return data;
  } catch {
    return newsCache ?? [];
  }
}
