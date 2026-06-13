import { Router } from "express";

const router = Router();

const API_BASE = "https://api.football-data.org/v4";
const FINISHED_STATUSES = new Set(["FINISHED", "AWARDED"]);
const IN_PLAY_STATUSES = new Set(["IN_PLAY", "PAUSED", "HALF_TIME", "EXTRA_TIME", "PENALTY_SHOOTOUT"]);

function parseGroupe(group: string | null): string {
  if (!group) return "?";
  // "GROUP_A" → "A"
  const m = group.match(/GROUP_([A-Z]+)/i);
  return m ? m[1] : group;
}

function formatDate(utcDate: string): string {
  const d = new Date(utcDate);
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  });
}

function formatTime(utcDate: string): string {
  const d = new Date(utcDate);
  return d.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapMatch(m: any): Record<string, unknown> {
  const scoreHome = m.score?.fullTime?.home;
  const scoreAway = m.score?.fullTime?.away;

  return {
    id: String(m.id),
    domicile: m.homeTeam?.name ?? "TBD",
    exterieur: m.awayTeam?.name ?? "TBD",
    drapeauDomicile: m.homeTeam?.crest ?? "",
    drapeauExterieur: m.awayTeam?.crest ?? "",
    abrevDomicile: m.homeTeam?.tla ?? "",
    abrevExterieur: m.awayTeam?.tla ?? "",
    date: formatDate(m.utcDate),
    heure: formatTime(m.utcDate),
    utcDate: m.utcDate ?? "",
    stade: "",
    ville: "",
    groupe: parseGroupe(m.group ?? null),
    stage: m.stage ?? "",
    matchday: m.matchday ?? null,
    joue: FINISHED_STATUSES.has(m.status),
    enCours: IN_PLAY_STATUSES.has(m.status),
    status: m.status ?? "",
    scoreDomicile: scoreHome ?? null,
    scoreExterieur: scoreAway ?? null,
  };
}

router.get("/wc/standings", async (req, res) => {
  const apiKey = process.env["FOOTBALL_DATA_KEY"];
  if (!apiKey) {
    res.status(503).json({ error: "FOOTBALL_DATA_KEY not configured" });
    return;
  }

  const season = req.query["season"] ?? "2026";

  try {
    const url = `${API_BASE}/competitions/WC/standings?season=${season}`;
    const apiRes = await fetch(url, {
      headers: { "X-Auth-Token": apiKey, "Accept": "application/json" },
    });

    if (!apiRes.ok) {
      res.status(502).json({ error: "Upstream API error", status: apiRes.status });
      return;
    }

    const data = await apiRes.json() as { standings?: any[] };
    const standings = data.standings ?? [];

    const result: Record<string, unknown[]> = {};

    for (const standing of standings) {
      if (standing.type !== "TOTAL") continue;
      const groupe = parseGroupe(standing.group ?? "");
      const table = (standing.table ?? []).map((entry: any) => ({
        nom: entry.team?.name ?? "TBD",
        drapeau: "",
        crest: entry.team?.crest ?? "",
        groupe,
        joues: entry.playedGames ?? 0,
        victoires: entry.won ?? 0,
        nuls: entry.draw ?? 0,
        defaites: entry.lost ?? 0,
        buts: entry.goalsFor ?? 0,
        butsEncaisses: entry.goalsAgainst ?? 0,
        points: entry.points ?? 0,
        forme: entry.form ?? "",
      }));
      result[groupe] = table;
    }

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch standings");
    res.status(500).json({ error: "Internal error" });
  }
});

router.get("/wc/fixtures/:id", async (req, res) => {
  const apiKey = process.env["FOOTBALL_DATA_KEY"];
  if (!apiKey) {
    res.status(503).json({ error: "FOOTBALL_DATA_KEY not configured" });
    return;
  }

  const { id } = req.params;

  try {
    const url = `${API_BASE}/matches/${id}`;
    const apiRes = await fetch(url, {
      headers: { "X-Auth-Token": apiKey, "Accept": "application/json" },
    });

    if (!apiRes.ok) {
      res.status(502).json({ error: "Upstream API error", status: apiRes.status });
      return;
    }

    const m = await apiRes.json() as any;
    const joue = FINISHED_STATUSES.has(m.status);
    const enCours = IN_PLAY_STATUSES.has(m.status);
    const scoreHome = m.score?.fullTime?.home;
    const scoreAway = m.score?.fullTime?.away;
    const halfHome = m.score?.halfTime?.home;
    const halfAway = m.score?.halfTime?.away;

    const homeId = m.homeTeam?.id;

    // ── Buts ──────────────────────────────────────────────────────────────────
    const buts = (m.goals ?? []).map((g: any) => ({
      minute: g.minute ?? 0,
      minuteAddons: g.injuryTime ?? null,
      type: g.type ?? "REGULAR",           // REGULAR | PENALTY | OWN_GOAL
      equipe: g.team?.id === homeId ? "domicile" : "exterieur",
      buteur: g.scorer?.name ?? "Inconnu",
      passe: g.assist?.name ?? null,
    }));

    // ── Cartons ───────────────────────────────────────────────────────────────
    const cartons = (m.bookings ?? []).map((b: any) => ({
      minute: b.minute ?? 0,
      minuteAddons: b.injuryTime ?? null,
      type: b.card ?? "YELLOW_CARD",       // YELLOW_CARD | RED_CARD | YELLOW_RED_CARD
      equipe: b.team?.id === homeId ? "domicile" : "exterieur",
      joueur: b.player?.name ?? "Inconnu",
    }));

    res.json({
      id: String(m.id),
      domicile: m.homeTeam?.name ?? "TBD",
      exterieur: m.awayTeam?.name ?? "TBD",
      drapeauDomicile: m.homeTeam?.crest ?? "",
      drapeauExterieur: m.awayTeam?.crest ?? "",
      abrevDomicile: m.homeTeam?.tla ?? "",
      abrevExterieur: m.awayTeam?.tla ?? "",
      date: formatDate(m.utcDate),
      heure: formatTime(m.utcDate),
      utcDate: m.utcDate,
      stade: m.venue ?? "",
      ville: "",
      groupe: parseGroupe(m.group ?? null),
      stage: m.stage ?? "",
      matchday: m.matchday ?? null,
      joue,
      enCours,
      status: m.status ?? "",
      scoreDomicile: scoreHome ?? null,
      scoreExterieur: scoreAway ?? null,
      scoreMiTempsDomicile: halfHome ?? null,
      scoreMiTempsExterieur: halfAway ?? null,
      buts,
      cartons,
      arbitres: (m.referees ?? []).map((r: any) => r.name).filter(Boolean),
      competition: m.competition?.name ?? "FIFA World Cup",
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch match detail");
    res.status(500).json({ error: "Internal error" });
  }
});

router.get("/wc/fixtures", async (req, res) => {
  const apiKey = process.env["FOOTBALL_DATA_KEY"];
  if (!apiKey) {
    res.status(503).json({ error: "FOOTBALL_DATA_KEY not configured" });
    return;
  }

  const season = req.query["season"] ?? "2026";

  try {
    const url = `${API_BASE}/competitions/WC/matches?season=${season}`;
    const apiRes = await fetch(url, {
      headers: {
        "X-Auth-Token": apiKey,
        "Accept": "application/json",
      },
    });

    if (!apiRes.ok) {
      const body = await apiRes.text();
      req.log.error({ status: apiRes.status, body }, "football-data.org upstream error");
      res.status(502).json({ error: "Upstream API error", status: apiRes.status });
      return;
    }

    const data = await apiRes.json() as { matches?: any[] };

    if (!Array.isArray(data.matches) || data.matches.length === 0) {
      req.log.warn("football-data.org returned no matches");
      res.status(200).json([]);
      return;
    }

    res.json(data.matches.map(mapMatch));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch from football-data.org");
    res.status(500).json({ error: "Internal error fetching fixtures" });
  }
});

export default router;
