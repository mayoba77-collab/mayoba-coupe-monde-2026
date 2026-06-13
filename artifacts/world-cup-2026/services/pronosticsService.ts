/**
 * pronosticsService.ts — Sauvegarde locale des pronostics (multi-joueurs)
 *
 * Stockage :
 *  - Joueur par défaut "Moi" → clé @wc2026_pronostics  (rétro-compatible)
 *  - Autres joueurs         → clé @wc2026_pronostics_{id}
 *  - Liste des joueurs      → clé @wc2026_joueurs
 *
 * Format pronostics : { [matchId]: { matchId, scoreDomicile, scoreExterieur, savedAt } }
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY_PRONOSTICS_DEFAULT = "@wc2026_pronostics";
const KEY_JOUEURS = "@wc2026_joueurs";

export interface Pronostic {
  matchId: string;
  scoreDomicile: number;
  scoreExterieur: number;
  savedAt: string;
}

export interface Joueur {
  id: string;
  nom: string;
  avatar: string;
  createdAt: string;
}

type PronosticsMap = Record<string, Pronostic>;

// ─── Joueurs ─────────────────────────────────────────────────────────────────

const DEFAULT_JOUEUR: Joueur = {
  id: "default",
  nom: "Moi",
  avatar: "🙋",
  createdAt: new Date(0).toISOString(),
};

function pronosticsKeyFor(joueurId: string): string {
  return joueurId === "default" ? KEY_PRONOSTICS_DEFAULT : `@wc2026_pronostics_${joueurId}`;
}

export async function getJoueurs(): Promise<Joueur[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_JOUEURS);
    const extras: Joueur[] = raw ? (JSON.parse(raw) as Joueur[]) : [];
    return [DEFAULT_JOUEUR, ...extras];
  } catch {
    return [DEFAULT_JOUEUR];
  }
}

export async function addJoueur(nom: string, avatar: string): Promise<Joueur> {
  const id = `joueur_${Date.now()}`;
  const joueur: Joueur = { id, nom: nom.trim(), avatar, createdAt: new Date().toISOString() };
  const joueurs = await getJoueurs();
  const extras = joueurs.filter((j) => j.id !== "default");
  extras.push(joueur);
  await AsyncStorage.setItem(KEY_JOUEURS, JSON.stringify(extras));
  return joueur;
}

export async function removeJoueur(joueurId: string): Promise<void> {
  if (joueurId === "default") return;
  const joueurs = await getJoueurs();
  const extras = joueurs.filter((j) => j.id !== "default" && j.id !== joueurId);
  await AsyncStorage.setItem(KEY_JOUEURS, JSON.stringify(extras));
  await AsyncStorage.removeItem(pronosticsKeyFor(joueurId));
}

export async function updateJoueurNom(joueurId: string, nom: string): Promise<void> {
  if (joueurId === "default") return;
  const joueurs = await getJoueurs();
  const extras = joueurs
    .filter((j) => j.id !== "default")
    .map((j) => (j.id === joueurId ? { ...j, nom: nom.trim() } : j));
  await AsyncStorage.setItem(KEY_JOUEURS, JSON.stringify(extras));
}

// ─── Pronostics par joueur ────────────────────────────────────────────────────

async function readPronosticsFor(joueurId: string): Promise<PronosticsMap> {
  try {
    const raw = await AsyncStorage.getItem(pronosticsKeyFor(joueurId));
    return raw ? (JSON.parse(raw) as PronosticsMap) : {};
  } catch {
    return {};
  }
}

export async function getPronosticsForJoueur(joueurId: string): Promise<PronosticsMap> {
  return readPronosticsFor(joueurId);
}

export async function savePronosticForJoueur(
  joueurId: string,
  matchId: string,
  scoreDomicile: number,
  scoreExterieur: number,
): Promise<void> {
  const all = await readPronosticsFor(joueurId);
  all[matchId] = { matchId, scoreDomicile, scoreExterieur, savedAt: new Date().toISOString() };
  await AsyncStorage.setItem(pronosticsKeyFor(joueurId), JSON.stringify(all));
}

export async function deletePronosticForJoueur(joueurId: string, matchId: string): Promise<void> {
  const all = await readPronosticsFor(joueurId);
  delete all[matchId];
  await AsyncStorage.setItem(pronosticsKeyFor(joueurId), JSON.stringify(all));
}

// ─── API joueur par défaut (rétro-compatible avec les écrans existants) ──────

async function readAll(): Promise<PronosticsMap> {
  return readPronosticsFor("default");
}

export async function getAllPronostics(): Promise<PronosticsMap> {
  return readAll();
}

export async function getPronostic(matchId: string): Promise<Pronostic | null> {
  const all = await readAll();
  return all[matchId] ?? null;
}

export async function savePronostic(
  matchId: string,
  scoreDomicile: number,
  scoreExterieur: number,
): Promise<void> {
  return savePronosticForJoueur("default", matchId, scoreDomicile, scoreExterieur);
}

export async function deletePronostic(matchId: string): Promise<void> {
  return deletePronosticForJoueur("default", matchId);
}

export async function clearAllPronostics(): Promise<void> {
  await AsyncStorage.removeItem(KEY_PRONOSTICS_DEFAULT);
}
