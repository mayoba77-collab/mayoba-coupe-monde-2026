/**
 * rankingService.ts — Calcul du classement des pronostiqueurs
 *
 * Règles :
 *  - 3 pts : score exact (ex : prono 2-1, résultat 2-1)
 *  - 1 pt  : bon résultat (victoire / nul / défaite correct, score différent)
 *  - 0 pt  : mauvais résultat
 *
 * Seuls les matchs terminés (joue === true, scores non null) sont évalués.
 */

import type { Match } from "@/constants/data";
import { getMatchs } from "@/services/dataService";
import {
  type Joueur,
  type Pronostic,
  getJoueurs,
  getPronosticsForJoueur,
} from "@/services/pronosticsService";

export interface PronosticEvalue {
  matchId: string;
  pronostic: Pronostic;
  points: number;
  exact: boolean;
  bonResultat: boolean;
}

export interface JoueurScore {
  joueur: Joueur;
  points: number;
  exact: number;
  bonResultat: number;
  mauvais: number;
  pronostiquesCount: number;
  matchsEvalues: number;
  detail: PronosticEvalue[];
}

type Resultat = "domicile" | "nul" | "exterieur";

function getResultat(dom: number, ext: number): Resultat {
  if (dom > ext) return "domicile";
  if (ext > dom) return "exterieur";
  return "nul";
}

export function calculatePoints(pronostic: Pronostic, match: Match): number {
  const rd = match.scoreDomicile;
  const re = match.scoreExterieur;
  if (rd === null || re === null) return 0;

  if (pronostic.scoreDomicile === rd && pronostic.scoreExterieur === re) return 3;

  const resultMatch = getResultat(rd, re);
  const resultProno = getResultat(pronostic.scoreDomicile, pronostic.scoreExterieur);
  if (resultMatch === resultProno) return 1;

  return 0;
}

export function evaluatePronostic(pronostic: Pronostic, match: Match): PronosticEvalue {
  const pts = calculatePoints(pronostic, match);
  return {
    matchId: match.id,
    pronostic,
    points: pts,
    exact: pts === 3,
    bonResultat: pts === 1,
  };
}

export async function getScoreboard(): Promise<JoueurScore[]> {
  const [joueurs, allMatchs] = await Promise.all([getJoueurs(), getMatchs()]);

  const matchsTermines = allMatchs.filter(
    (m) => m.joue && m.scoreDomicile !== null && m.scoreExterieur !== null,
  );
  const matchById = new Map<string, Match>(matchsTermines.map((m) => [m.id, m]));

  const scores: JoueurScore[] = await Promise.all(
    joueurs.map(async (joueur) => {
      const pronostics = await getPronosticsForJoueur(joueur.id);
      const detail: PronosticEvalue[] = [];
      let points = 0;
      let exact = 0;
      let bonResultat = 0;
      let mauvais = 0;
      let matchsEvalues = 0;

      for (const [matchId, prono] of Object.entries(pronostics)) {
        const match = matchById.get(matchId);
        if (!match) continue;
        matchsEvalues++;
        const ev = evaluatePronostic(prono, match);
        detail.push(ev);
        points += ev.points;
        if (ev.exact) exact++;
        else if (ev.bonResultat) bonResultat++;
        else mauvais++;
      }

      return {
        joueur,
        points,
        exact,
        bonResultat,
        mauvais,
        pronostiquesCount: Object.keys(pronostics).length,
        matchsEvalues,
        detail,
      };
    }),
  );

  return scores.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.exact !== a.exact) return b.exact - a.exact;
    if (b.bonResultat !== a.bonResultat) return b.bonResultat - a.bonResultat;
    return a.joueur.nom.localeCompare(b.joueur.nom);
  });
}
