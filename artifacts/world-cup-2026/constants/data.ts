/**
 * data.ts — Interfaces TypeScript uniquement.
 *
 * Les données brutes sont dans :
 *   - data/matches.json
 *   - data/classement.json
 *
 * L'accès aux données passe par :
 *   - services/dataService.ts  (fonctions async, remplaçables par des appels API)
 */

export interface Match {
  id: string;
  domicile: string;
  exterieur: string;
  drapeauDomicile: string;
  drapeauExterieur: string;
  abrevDomicile?: string;
  abrevExterieur?: string;
  date: string;
  heure: string;
  utcDate?: string;
  stade: string;
  ville: string;
  groupe: string;
  stage?: string;
  matchday?: number | null;
  joue: boolean;
  enCours?: boolean;
  status?: string;
  scoreDomicile: number | null;
  scoreExterieur: number | null;
}

export interface EquipeClassement {
  nom: string;
  drapeau: string;
  crest?: string;
  groupe: string;
  joues: number;
  victoires: number;
  nuls: number;
  defaites: number;
  buts: number;
  butsEncaisses: number;
  points: number;
  forme?: string;
}

export interface Stats {
  totalEquipes: number;
  totalMatchs: number;
  totalGroupes: number;
  dateDebut: string;
  dateFin: string;
  matchsJoues: number;
  butsMarques: number;
}

export const groupes = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"] as const;
export type Groupe = (typeof groupes)[number];
