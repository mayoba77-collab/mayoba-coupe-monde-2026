import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FlagBubble } from "@/components/FlagBubble";
import { useColors } from "@/hooks/useColors";
import { getMatchDetail } from "@/services/dataService";
import {
  deletePronostic,
  getPronostic,
  savePronostic,
  type Pronostic,
} from "@/services/pronosticsService";

// ─── Types ────────────────────────────────────────────────────────────────────

interface But {
  minute: number;
  minuteAddons?: number | null;
  type: "REGULAR" | "PENALTY" | "OWN_GOAL";
  equipe: "domicile" | "exterieur";
  buteur: string;
  passe?: string | null;
}

interface Carton {
  minute: number;
  minuteAddons?: number | null;
  type: "YELLOW_CARD" | "RED_CARD" | "YELLOW_RED_CARD";
  equipe: "domicile" | "exterieur";
  joueur: string;
}

interface MatchDetail {
  id: string;
  domicile: string;
  exterieur: string;
  drapeauDomicile: string;
  drapeauExterieur: string;
  abrevDomicile?: string;
  abrevExterieur?: string;
  date: string;
  heure: string;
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
  scoreMiTempsDomicile?: number | null;
  scoreMiTempsExterieur?: number | null;
  buts?: But[];
  cartons?: Carton[];
  arbitres?: string[];
  competition?: string;
}

// ─── Sous-composants ──────────────────────────────────────────────────────────

function StatusBadge({ status, enCours }: { status?: string; enCours?: boolean }) {
  const colors = useColors();
  if (enCours) {
    return (
      <View style={[s.badge, { backgroundColor: colors.green }]}>
        <View style={s.liveDot} />
        <Text style={s.badgeText}>EN DIRECT</Text>
      </View>
    );
  }
  if (status === "FINISHED" || status === "AWARDED") {
    return (
      <View style={[s.badge, { backgroundColor: colors.navy }]}>
        <Text style={s.badgeText}>TERMINÉ</Text>
      </View>
    );
  }
  return (
    <View style={[s.badge, { backgroundColor: colors.gold }]}>
      <Text style={[s.badgeText, { color: colors.navy }]}>À VENIR</Text>
    </View>
  );
}

function SectionCard({ children, style }: { children: React.ReactNode; style?: object }) {
  const colors = useColors();
  return (
    <View
      style={[
        s.card,
        { backgroundColor: colors.card },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function MinuteTag({ minute, addons }: { minute: number; addons?: number | null }) {
  const colors = useColors();
  const label = addons ? `${minute}+${addons}'` : `${minute}'`;
  return (
    <View style={[s.minuteTag, { backgroundColor: colors.navy + "18" }]}>
      <Text style={[s.minuteTagText, { color: colors.navy }]}>{label}</Text>
    </View>
  );
}

/** Ligne d'un but côté domicile (aligné à droite) */
function ButDomRow({ but }: { but: But }) {
  const colors = useColors();
  const icon = but.type === "PENALTY" ? "⚽ P" : but.type === "OWN_GOAL" ? "⚽ csc" : "⚽";
  return (
    <View style={s.butRowDom}>
      <View style={s.butTextDom}>
        <Text style={[s.buteurName, { color: colors.foreground }]} numberOfLines={1}>
          {but.buteur}
        </Text>
        {but.type !== "REGULAR" && (
          <Text style={[s.butType, { color: colors.mutedForeground }]}>
            {but.type === "PENALTY" ? "penalty" : "c.s.c."}
          </Text>
        )}
        {but.passe && (
          <Text style={[s.butAssist, { color: colors.mutedForeground }]} numberOfLines={1}>
            ↳ {but.passe}
          </Text>
        )}
      </View>
      <Text style={s.butIcon}>{icon}</Text>
      <MinuteTag minute={but.minute} addons={but.minuteAddons} />
    </View>
  );
}

/** Ligne d'un but côté extérieur (aligné à gauche) */
function ButExtRow({ but }: { but: But }) {
  const colors = useColors();
  const icon = but.type === "PENALTY" ? "⚽ P" : but.type === "OWN_GOAL" ? "⚽ csc" : "⚽";
  return (
    <View style={s.butRowExt}>
      <MinuteTag minute={but.minute} addons={but.minuteAddons} />
      <Text style={s.butIcon}>{icon}</Text>
      <View style={s.butTextExt}>
        <Text style={[s.buteurName, { color: colors.foreground }]} numberOfLines={1}>
          {but.buteur}
        </Text>
        {but.type !== "REGULAR" && (
          <Text style={[s.butType, { color: colors.mutedForeground }]}>
            {but.type === "PENALTY" ? "penalty" : "c.s.c."}
          </Text>
        )}
        {but.passe && (
          <Text style={[s.butAssist, { color: colors.mutedForeground }]} numberOfLines={1}>
            ↳ {but.passe}
          </Text>
        )}
      </View>
    </View>
  );
}

function CartonIcon({ type }: { type: Carton["type"] }) {
  if (type === "RED_CARD") return <View style={[s.cartonRect, { backgroundColor: "#E53935" }]} />;
  if (type === "YELLOW_RED_CARD")
    return (
      <View style={s.cartonDouble}>
        <View style={[s.cartonRect, s.cartonSmall, { backgroundColor: "#FDD835" }]} />
        <View style={[s.cartonRect, s.cartonSmall, { backgroundColor: "#E53935", marginLeft: -4 }]} />
      </View>
    );
  return <View style={[s.cartonRect, { backgroundColor: "#FDD835" }]} />;
}

function CartonDomRow({ c }: { c: Carton }) {
  const colors = useColors();
  return (
    <View style={s.cartonRowDom}>
      <Text style={[s.cartonName, { color: colors.foreground }]} numberOfLines={1}>
        {c.joueur}
      </Text>
      <CartonIcon type={c.type} />
      <MinuteTag minute={c.minute} addons={c.minuteAddons} />
    </View>
  );
}

function CartonExtRow({ c }: { c: Carton }) {
  const colors = useColors();
  return (
    <View style={s.cartonRowExt}>
      <MinuteTag minute={c.minute} addons={c.minuteAddons} />
      <CartonIcon type={c.type} />
      <Text style={[s.cartonName, { color: colors.foreground }]} numberOfLines={1}>
        {c.joueur}
      </Text>
    </View>
  );
}

// ─── Écran principal ──────────────────────────────────────────────────────────

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [pronostic, setPronostic] = useState<Pronostic | null>(null);
  const [domInput, setDomInput] = useState("");
  const [extInput, setExtInput] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const extRef = useRef<TextInput>(null);

  const fetchMatch = React.useCallback(
    (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      Promise.all([getMatchDetail(id), getPronostic(id)]).then(([m, p]) => {
        setMatch(m as MatchDetail);
        setPronostic(p);
        if (p) {
          setDomInput(String(p.scoreDomicile));
          setExtInput(String(p.scoreExterieur));
          setEditing(false);
        } else if (!silent) {
          setEditing(true);
        }
        setLoading(false);
      });
    },
    [id],
  );

  useEffect(() => { fetchMatch(); }, [fetchMatch]);

  useEffect(() => {
    if (!match?.enCours) return;
    const timer = setInterval(() => fetchMatch(true), 30_000);
    return () => clearInterval(timer);
  }, [match?.enCours, fetchMatch]);

  const canSave =
    domInput.trim() !== "" && extInput.trim() !== "" &&
    !isNaN(Number(domInput)) && !isNaN(Number(extInput)) &&
    Number(domInput) >= 0 && Number(extInput) >= 0;

  async function handleSave() {
    if (!canSave || !id) return;
    setSaving(true);
    await savePronostic(id, Number(domInput), Number(extInput));
    setPronostic({ matchId: id, scoreDomicile: Number(domInput), scoreExterieur: Number(extInput), savedAt: new Date().toISOString() });
    setEditing(false);
    setSaving(false);
  }

  async function handleDelete() {
    if (!id) return;
    await deletePronostic(id);
    setPronostic(null);
    setDomInput(""); setExtInput(""); setEditing(true);
  }

  if (loading) {
    return (
      <View style={[s.loader, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.red} />
      </View>
    );
  }
  if (!match) {
    return (
      <View style={[s.loader, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground }}>Match introuvable</Text>
      </View>
    );
  }

  const domWin = (match.scoreDomicile ?? 0) > (match.scoreExterieur ?? 0);
  const extWin = (match.scoreExterieur ?? 0) > (match.scoreDomicile ?? 0);
  const stageLabel = match.stage === "GROUP_STAGE"
    ? `Groupe ${match.groupe}`
    : (match.stage?.replace(/_/g, " ") ?? "");

  const butsDom = (match.buts ?? []).filter((b) => b.equipe === "domicile");
  const butsExt = (match.buts ?? []).filter((b) => b.equipe === "exterieur");
  const cartonsDom = (match.cartons ?? []).filter((c) => c.equipe === "domicile");
  const cartonsExt = (match.cartons ?? []).filter((c) => c.equipe === "exterieur");
  const hasButs = (match.buts ?? []).length > 0;
  const hasCartons = (match.cartons ?? []).length > 0;

  return (
    <ScrollView
      style={[s.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* ══════════════ HERO ══════════════ */}
      <View style={[s.hero, { backgroundColor: colors.navy, paddingTop: topInset + 12 }]}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>

        {/* Compétition + statut */}
        <View style={s.heroMeta}>
          <View style={s.heroBadgeRow}>
            <View style={[s.compBadge, { backgroundColor: "rgba(255,255,255,0.1)" }]}>
              <MaterialCommunityIcons name="trophy" size={11} color={colors.gold} />
              <Text style={[s.compText, { color: colors.gold }]}>
                {match.competition ?? "FIFA World Cup 2026"}
              </Text>
            </View>
            <StatusBadge status={match.status} enCours={match.enCours} />
          </View>
          {stageLabel ? (
            <Text style={[s.stageText, { color: "rgba(255,255,255,0.45)" }]}>
              {stageLabel}{match.matchday ? ` · Journée ${match.matchday}` : ""}
            </Text>
          ) : null}
        </View>

        {/* Équipes + score */}
        <View style={s.teamsRow}>
          <View style={s.teamBlock}>
            <FlagBubble flag={match.drapeauDomicile} size={80} bg="rgba(255,255,255,0.1)" />
            <Text style={[s.teamName, { color: "#FFF" }]} numberOfLines={2}>{match.domicile}</Text>
            {match.abrevDomicile ? (
              <Text style={[s.teamAbrev, { color: "rgba(255,255,255,0.35)" }]}>{match.abrevDomicile}</Text>
            ) : null}
          </View>

          {match.joue || match.enCours ? (
            <View style={s.scoreCenter}>
              <View style={[s.scoreBox, { backgroundColor: "rgba(255,255,255,0.08)" }]}>
                <Text style={[s.scoreNum, { color: domWin ? colors.gold : "#FFF" }]}>
                  {match.scoreDomicile}
                </Text>
                <Text style={[s.scoreSep, { color: "rgba(255,255,255,0.3)" }]}>—</Text>
                <Text style={[s.scoreNum, { color: extWin ? colors.gold : "#FFF" }]}>
                  {match.scoreExterieur}
                </Text>
              </View>
              {match.scoreMiTempsDomicile !== null && match.scoreMiTempsDomicile !== undefined && (
                <Text style={[s.halfTime, { color: "rgba(255,255,255,0.35)" }]}>
                  Mi-temps : {match.scoreMiTempsDomicile} – {match.scoreMiTempsExterieur}
                </Text>
              )}
            </View>
          ) : (
            <View style={s.scoreCenter}>
              <Text style={[s.vsText, { color: colors.gold }]}>VS</Text>
              <Text style={[s.heroTime, { color: "rgba(255,255,255,0.55)" }]}>{match.heure}</Text>
            </View>
          )}

          <View style={s.teamBlock}>
            <FlagBubble flag={match.drapeauExterieur} size={80} bg="rgba(255,255,255,0.1)" />
            <Text style={[s.teamName, { color: "#FFF" }]} numberOfLines={2}>{match.exterieur}</Text>
            {match.abrevExterieur ? (
              <Text style={[s.teamAbrev, { color: "rgba(255,255,255,0.35)" }]}>{match.abrevExterieur}</Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* ══════════════ BUTEURS ══════════════ */}
      {hasButs && (
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={[s.sectionTitle, { color: colors.foreground }]}>Buteurs</Text>
            <View style={[s.sectionBadge, { backgroundColor: colors.green + "18" }]}>
              <Text style={[s.sectionBadgeText, { color: colors.green }]}>
                {match.buts!.length} but{match.buts!.length > 1 ? "s" : ""}
              </Text>
            </View>
          </View>
          <SectionCard>
            {/* Header équipes */}
            <View style={[s.duelHeader, { borderBottomColor: colors.border }]}>
              <View style={s.duelTeamLeft}>
                <FlagBubble flag={match.drapeauDomicile} size={22} bg={colors.muted} />
                <Text style={[s.duelTeamName, { color: colors.foreground }]} numberOfLines={1}>
                  {match.abrevDomicile || match.domicile}
                </Text>
              </View>
              <MaterialCommunityIcons name="soccer" size={16} color={colors.mutedForeground} />
              <View style={s.duelTeamRight}>
                <Text style={[s.duelTeamName, { color: colors.foreground, textAlign: "right" }]} numberOfLines={1}>
                  {match.abrevExterieur || match.exterieur}
                </Text>
                <FlagBubble flag={match.drapeauExterieur} size={22} bg={colors.muted} />
              </View>
            </View>

            {/* Grille buteurs */}
            <View style={s.butsGrid}>
              {/* Colonne gauche — domicile */}
              <View style={[s.butsCol, s.butsColLeft]}>
                {butsDom.length === 0 ? (
                  <Text style={[s.noEvent, { color: colors.mutedForeground }]}>—</Text>
                ) : (
                  butsDom.map((b, i) => <ButDomRow key={i} but={b} />)
                )}
              </View>

              {/* Séparateur */}
              <View style={[s.butsDivider, { backgroundColor: colors.border }]} />

              {/* Colonne droite — extérieur */}
              <View style={[s.butsCol, s.butsColRight]}>
                {butsExt.length === 0 ? (
                  <Text style={[s.noEvent, { color: colors.mutedForeground }]}>—</Text>
                ) : (
                  butsExt.map((b, i) => <ButExtRow key={i} but={b} />)
                )}
              </View>
            </View>
          </SectionCard>
        </View>
      )}

      {/* ══════════════ CARTONS ══════════════ */}
      {hasCartons && (
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={[s.sectionTitle, { color: colors.foreground }]}>Cartons</Text>
            <View style={s.cartonLegend}>
              {(match.cartons ?? []).some((c) => c.type === "YELLOW_CARD" || c.type === "YELLOW_RED_CARD") && (
                <View style={[s.cartonRect, s.cartonLegendRect, { backgroundColor: "#FDD835" }]} />
              )}
              {(match.cartons ?? []).some((c) => c.type === "RED_CARD" || c.type === "YELLOW_RED_CARD") && (
                <View style={[s.cartonRect, s.cartonLegendRect, { backgroundColor: "#E53935" }]} />
              )}
            </View>
          </View>
          <SectionCard>
            <View style={[s.duelHeader, { borderBottomColor: colors.border }]}>
              <View style={s.duelTeamLeft}>
                <FlagBubble flag={match.drapeauDomicile} size={22} bg={colors.muted} />
                <Text style={[s.duelTeamName, { color: colors.foreground }]} numberOfLines={1}>
                  {match.abrevDomicile || match.domicile}
                </Text>
              </View>
              <MaterialCommunityIcons name="card-multiple" size={16} color={colors.mutedForeground} />
              <View style={s.duelTeamRight}>
                <Text style={[s.duelTeamName, { color: colors.foreground, textAlign: "right" }]} numberOfLines={1}>
                  {match.abrevExterieur || match.exterieur}
                </Text>
                <FlagBubble flag={match.drapeauExterieur} size={22} bg={colors.muted} />
              </View>
            </View>

            <View style={s.butsGrid}>
              <View style={[s.butsCol, s.butsColLeft]}>
                {cartonsDom.length === 0 ? (
                  <Text style={[s.noEvent, { color: colors.mutedForeground }]}>—</Text>
                ) : (
                  cartonsDom.map((c, i) => <CartonDomRow key={i} c={c} />)
                )}
              </View>
              <View style={[s.butsDivider, { backgroundColor: colors.border }]} />
              <View style={[s.butsCol, s.butsColRight]}>
                {cartonsExt.length === 0 ? (
                  <Text style={[s.noEvent, { color: colors.mutedForeground }]}>—</Text>
                ) : (
                  cartonsExt.map((c, i) => <CartonExtRow key={i} c={c} />)
                )}
              </View>
            </View>
          </SectionCard>
        </View>
      )}

      {/* ══════════════ INFORMATIONS ══════════════ */}
      <View style={s.section}>
        <Text style={[s.sectionTitle, { color: colors.foreground }]}>Informations</Text>
        <SectionCard style={s.infoCard}>
          {[
            { icon: "calendar-month", label: "Date", value: match.date },
            { icon: "clock-outline", label: "Heure", value: `${match.heure} (heure française)` },
            ...(match.stade ? [{ icon: "stadium", label: "Stade", value: match.stade }] : []),
            ...(match.ville ? [{ icon: "map-marker", label: "Ville", value: match.ville }] : []),
            { icon: "shield-half-full", label: "Compétition", value: match.competition ?? "FIFA World Cup 2026" },
          ].map((row, i, arr) => (
            <View
              key={row.label}
              style={[
                s.infoRow,
                i < arr.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              <MaterialCommunityIcons name={row.icon as any} size={16} color={colors.red} />
              <View style={s.infoRowText}>
                <Text style={[s.infoLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
                <Text style={[s.infoValue, { color: colors.foreground }]}>{row.value}</Text>
              </View>
            </View>
          ))}
        </SectionCard>
      </View>

      {/* ══════════════ PRONOSTIC ══════════════ */}
      {!match.joue && !match.enCours && (
        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: colors.foreground }]}>Mon pronostic</Text>
          <SectionCard style={s.pronoCard}>
            {editing ? (
              <>
                <Text style={[s.pronoHint, { color: colors.mutedForeground }]}>
                  Entrez votre score prédit pour ce match
                </Text>
                <View style={s.pronoInputRow}>
                  <View style={s.pronoTeamInput}>
                    <FlagBubble flag={match.drapeauDomicile} size={36} bg={colors.muted} />
                    <Text style={[s.pronoTeamLabel, { color: colors.foreground }]} numberOfLines={1}>
                      {match.abrevDomicile || match.domicile}
                    </Text>
                    <TextInput
                      style={[s.pronoInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: domInput ? colors.navy : colors.border }]}
                      value={domInput}
                      onChangeText={(v) => setDomInput(v.replace(/[^0-9]/g, ""))}
                      keyboardType="number-pad" maxLength={2} placeholder="0"
                      placeholderTextColor={colors.mutedForeground}
                      returnKeyType="next" onSubmitEditing={() => extRef.current?.focus()} selectTextOnFocus
                    />
                  </View>
                  <Text style={[s.pronoCo, { color: colors.mutedForeground }]}>:</Text>
                  <View style={s.pronoTeamInput}>
                    <FlagBubble flag={match.drapeauExterieur} size={36} bg={colors.muted} />
                    <Text style={[s.pronoTeamLabel, { color: colors.foreground }]} numberOfLines={1}>
                      {match.abrevExterieur || match.exterieur}
                    </Text>
                    <TextInput
                      ref={extRef}
                      style={[s.pronoInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: extInput ? colors.navy : colors.border }]}
                      value={extInput}
                      onChangeText={(v) => setExtInput(v.replace(/[^0-9]/g, ""))}
                      keyboardType="number-pad" maxLength={2} placeholder="0"
                      placeholderTextColor={colors.mutedForeground} returnKeyType="done" selectTextOnFocus
                    />
                  </View>
                </View>
                <TouchableOpacity
                  style={[s.saveBtn, { backgroundColor: canSave ? colors.red : colors.muted }]}
                  onPress={handleSave} disabled={!canSave || saving}
                >
                  {saving ? <ActivityIndicator size="small" color="#FFF" /> : (
                    <>
                      <MaterialCommunityIcons name="content-save" size={16} color={canSave ? "#FFF" : colors.mutedForeground} />
                      <Text style={[s.saveBtnText, { color: canSave ? "#FFF" : colors.mutedForeground }]}>
                        Enregistrer le pronostic
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <View style={s.pronoSaved}>
                <View style={[s.pronoSavedScore, { backgroundColor: colors.navy }]}>
                  <Text style={[s.pronoSavedNum, { color: colors.gold }]}>{pronostic?.scoreDomicile}</Text>
                  <Text style={[s.pronoSavedSep, { color: "rgba(255,255,255,0.3)" }]}>:</Text>
                  <Text style={[s.pronoSavedNum, { color: colors.gold }]}>{pronostic?.scoreExterieur}</Text>
                </View>
                <View style={[s.pronoSavedBadge, { backgroundColor: colors.green + "18" }]}>
                  <MaterialCommunityIcons name="check-circle" size={14} color={colors.green} />
                  <Text style={[s.pronoSavedBadgeText, { color: colors.green }]}>Pronostic enregistré</Text>
                </View>
                <View style={s.pronoActions}>
                  <TouchableOpacity style={[s.editBtn, { backgroundColor: colors.muted }]} onPress={() => setEditing(true)}>
                    <MaterialCommunityIcons name="pencil" size={14} color={colors.navy} />
                    <Text style={[s.editBtnText, { color: colors.navy }]}>Modifier</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.delBtn, { backgroundColor: colors.red + "15" }]} onPress={handleDelete}>
                    <MaterialCommunityIcons name="trash-can-outline" size={14} color={colors.red} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </SectionCard>
        </View>
      )}

      {/* ══════════════ ARBITRAGE ══════════════ */}
      {match.arbitres && match.arbitres.length > 0 && (
        <View style={s.section}>
          <Text style={[s.sectionTitle, { color: colors.foreground }]}>Arbitrage</Text>
          <SectionCard style={s.infoCard}>
            {match.arbitres.map((a, i) => (
              <View
                key={a}
                style={[s.infoRow, i < match.arbitres!.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
              >
                <MaterialCommunityIcons name="whistle" size={16} color={colors.mutedForeground} />
                <Text style={[s.infoValue, { color: colors.foreground, marginLeft: 10 }]}>{a}</Text>
              </View>
            ))}
          </SectionCard>
        </View>
      )}
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },

  // Hero
  hero: { paddingBottom: 32 },
  backBtn: {
    marginLeft: 16, marginBottom: 8,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center", justifyContent: "center",
  },
  heroMeta: { paddingHorizontal: 16, marginBottom: 20, gap: 6 },
  heroBadgeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  compBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  compText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 0.5 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFF" },
  stageText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  teamsRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  teamBlock: { flex: 1, alignItems: "center", gap: 10 },
  teamName: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "center", lineHeight: 18 },
  teamAbrev: { fontSize: 11, fontFamily: "Inter_400Regular" },
  scoreCenter: { alignItems: "center", gap: 8, paddingHorizontal: 8 },
  scoreBox: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 20 },
  scoreNum: { fontSize: 36, fontFamily: "Inter_700Bold" },
  scoreSep: { fontSize: 24, fontFamily: "Inter_400Regular" },
  halfTime: { fontSize: 11, fontFamily: "Inter_400Regular" },
  vsText: { fontSize: 28, fontFamily: "Inter_700Bold" },
  heroTime: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // Layout
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  sectionBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  sectionBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  card: {
    borderRadius: 18, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },

  // Duel header (buts / cartons)
  duelHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1,
  },
  duelTeamLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  duelTeamRight: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 },
  duelTeamName: { fontSize: 12, fontFamily: "Inter_600SemiBold", flex: 1 },

  // Grille buts / cartons
  butsGrid: { flexDirection: "row", paddingVertical: 10 },
  butsCol: { flex: 1, paddingHorizontal: 10, gap: 8, paddingVertical: 4 },
  butsColLeft: { alignItems: "flex-end" },
  butsColRight: { alignItems: "flex-start" },
  butsDivider: { width: 1 },
  noEvent: { fontSize: 16, paddingVertical: 6 },

  // But rows
  butRowDom: { flexDirection: "row", alignItems: "center", gap: 5, justifyContent: "flex-end" },
  butRowExt: { flexDirection: "row", alignItems: "center", gap: 5 },
  butTextDom: { alignItems: "flex-end", flexShrink: 1 },
  butTextExt: { alignItems: "flex-start", flexShrink: 1 },
  buteurName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  butType: { fontSize: 10, fontFamily: "Inter_400Regular" },
  butAssist: { fontSize: 10, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  butIcon: { fontSize: 14 },

  // Minute tag
  minuteTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  minuteTagText: { fontSize: 11, fontFamily: "Inter_700Bold" },

  // Carton rows
  cartonRowDom: { flexDirection: "row", alignItems: "center", gap: 5, justifyContent: "flex-end" },
  cartonRowExt: { flexDirection: "row", alignItems: "center", gap: 5 },
  cartonName: { fontSize: 13, fontFamily: "Inter_600SemiBold", flexShrink: 1 },
  cartonRect: { width: 12, height: 18, borderRadius: 2 },
  cartonSmall: { width: 11, height: 16 },
  cartonDouble: { flexDirection: "row", alignItems: "center" },
  cartonLegend: { flexDirection: "row", gap: 4 },
  cartonLegendRect: { width: 10, height: 16 },

  // Infos
  infoCard: {},
  infoRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13, gap: 12 },
  infoRowText: { flex: 1 },
  infoLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 2 },
  infoValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  // Pronostic
  pronoCard: { padding: 16, gap: 14 },
  pronoHint: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  pronoInputRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 },
  pronoTeamInput: { alignItems: "center", gap: 6 },
  pronoTeamLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", maxWidth: 70, textAlign: "center" },
  pronoInput: { width: 56, height: 56, borderRadius: 14, borderWidth: 2, fontSize: 24, fontFamily: "Inter_700Bold", textAlign: "center" },
  pronoCo: { fontSize: 28, fontFamily: "Inter_700Bold", marginTop: 22 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  saveBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  pronoSaved: { alignItems: "center", gap: 12 },
  pronoSavedScore: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12, borderRadius: 16, gap: 10 },
  pronoSavedNum: { fontSize: 32, fontFamily: "Inter_700Bold" },
  pronoSavedSep: { fontSize: 20, fontFamily: "Inter_400Regular" },
  pronoSavedBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  pronoSavedBadgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  pronoActions: { flexDirection: "row", gap: 8 },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  editBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  delBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
