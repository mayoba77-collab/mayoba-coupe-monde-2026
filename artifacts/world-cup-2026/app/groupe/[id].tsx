import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FlagBubble } from "@/components/FlagBubble";
import { useColors } from "@/hooks/useColors";
import type { EquipeClassement, Match } from "@/constants/data";
import { getClassementGroupe, getMatchs } from "@/services/dataService";

function FormeDot({ r }: { r: string }) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.formeDot,
        {
          backgroundColor:
            r === "W" ? colors.green : r === "L" ? colors.red : colors.draw,
        },
      ]}
    />
  );
}

function MatchRow({ match, onPress }: { match: Match; onPress: () => void }) {
  const colors = useColors();
  const domWin = (match.scoreDomicile ?? 0) > (match.scoreExterieur ?? 0);
  const extWin = (match.scoreExterieur ?? 0) > (match.scoreDomicile ?? 0);

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.matchRow, { borderBottomColor: colors.border }]}
    >
      {/* Équipe domicile */}
      <View style={styles.matchTeamLeft}>
        <Text
          style={[
            styles.matchTeamName,
            { color: colors.foreground, textAlign: "right" },
            domWin && { fontFamily: "Inter_700Bold" },
          ]}
          numberOfLines={1}
        >
          {match.abrevDomicile || match.domicile}
        </Text>
        <FlagBubble flag={match.drapeauDomicile} size={28} bg={colors.muted} />
      </View>

      {/* Score / heure */}
      {match.joue ? (
        <View style={[styles.matchScore, { backgroundColor: colors.navy }]}>
          <Text style={[styles.matchScoreNum, { color: domWin ? colors.gold : "rgba(255,255,255,0.7)" }]}>
            {match.scoreDomicile}
          </Text>
          <Text style={[styles.matchScoreSep, { color: "rgba(255,255,255,0.3)" }]}>–</Text>
          <Text style={[styles.matchScoreNum, { color: extWin ? colors.gold : "rgba(255,255,255,0.7)" }]}>
            {match.scoreExterieur}
          </Text>
        </View>
      ) : match.enCours ? (
        <View style={[styles.matchScore, { backgroundColor: colors.green }]}>
          <Text style={[styles.matchScoreLive, { color: "#FFF" }]}>LIVE</Text>
        </View>
      ) : (
        <View style={[styles.matchScore, { backgroundColor: colors.muted }]}>
          <Text style={[styles.matchTime, { color: colors.mutedForeground }]}>{match.heure}</Text>
        </View>
      )}

      {/* Équipe extérieur */}
      <View style={styles.matchTeamRight}>
        <FlagBubble flag={match.drapeauExterieur} size={28} bg={colors.muted} />
        <Text
          style={[
            styles.matchTeamName,
            { color: colors.foreground, textAlign: "left" },
            extWin && { fontFamily: "Inter_700Bold" },
          ]}
          numberOfLines={1}
        >
          {match.abrevExterieur || match.exterieur}
        </Text>
      </View>

      <MaterialCommunityIcons name="chevron-right" size={14} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

export default function GroupeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const [equipes, setEquipes] = useState<EquipeClassement[]>([]);
  const [matchs, setMatchs] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      getClassementGroupe(id),
      getMatchs().then((all) => all.filter((m) => m.groupe === id)),
    ]).then(([eq, ms]) => {
      setEquipes(eq);
      setMatchs(ms);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.red} />
      </View>
    );
  }

  const joues = matchs.filter((m) => m.joue).length;
  const total = matchs.length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* ─── HERO ─── */}
      <View style={[styles.hero, { backgroundColor: colors.navy, paddingTop: topInset + 12 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <MaterialCommunityIcons name="arrow-left" size={22} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>

        <View style={styles.heroBody}>
          <View style={[styles.heroBadge, { backgroundColor: colors.red }]}>
            <Text style={styles.heroBadgeText}>GROUPE</Text>
          </View>
          <Text style={[styles.heroLetter, { color: "#FFF" }]}>{id}</Text>
          <Text style={[styles.heroSub, { color: "rgba(255,255,255,0.45)" }]}>
            {joues}/{total} matchs joués
          </Text>
        </View>

        {/* Équipes miniatures */}
        {equipes.length > 0 && (
          <View style={styles.heroCrests}>
            {equipes.map((eq) => (
              <FlagBubble
                key={eq.nom}
                flag={eq.crest || eq.drapeau}
                size={36}
                bg="rgba(255,255,255,0.1)"
              />
            ))}
          </View>
        )}
      </View>

      {/* ─── CLASSEMENT ─── */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Classement</Text>
        <View style={[styles.table, { backgroundColor: colors.card }]}>
          {/* Header */}
          <View style={[styles.tableHead, { backgroundColor: colors.navy }]}>
            <Text style={[styles.thPos, { color: "rgba(255,255,255,0.4)" }]}>#</Text>
            <Text style={[styles.thTeam, { color: "rgba(255,255,255,0.55)" }]}>Équipe</Text>
            {["J", "V", "N", "D", "DB", "Pts"].map((h) => (
              <Text
                key={h}
                style={[
                  styles.thCell,
                  { color: h === "Pts" ? colors.gold : "rgba(255,255,255,0.45)" },
                  h === "Pts" && { fontFamily: "Inter_700Bold" },
                ]}
              >
                {h}
              </Text>
            ))}
            <Text style={[styles.thForme, { color: "rgba(255,255,255,0.45)" }]}>Forme</Text>
          </View>

          {equipes.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucune donnée disponible
              </Text>
            </View>
          ) : (
            equipes.map((eq, index) => {
              const diff = eq.buts - eq.butsEncaisses;
              const isQ1 = index === 0;
              const isQ2 = index === 1;
              const formeItems = eq.forme
                ? eq.forme.split(",").filter(Boolean).slice(-3)
                : [];
              return (
                <View
                  key={eq.nom}
                  style={[
                    styles.tableRow,
                    { borderTopColor: colors.border },
                    isQ2 && { borderBottomWidth: 2, borderBottomColor: colors.gold + "80" },
                  ]}
                >
                  <View style={styles.posCol}>
                    {isQ1 ? (
                      <View style={[styles.posBubble, { backgroundColor: colors.red }]}>
                        <Text style={styles.posNum}>1</Text>
                      </View>
                    ) : isQ2 ? (
                      <View style={[styles.posBubble, { backgroundColor: colors.navy }]}>
                        <Text style={styles.posNum}>2</Text>
                      </View>
                    ) : (
                      <Text style={[styles.posPlain, { color: colors.mutedForeground }]}>{index + 1}</Text>
                    )}
                  </View>
                  <View style={styles.teamCol}>
                    <FlagBubble flag={eq.crest || eq.drapeau} size={26} bg={colors.muted} />
                    <Text
                      style={[
                        styles.teamName,
                        { color: colors.foreground },
                        isQ1 && { fontFamily: "Inter_700Bold" },
                      ]}
                      numberOfLines={1}
                    >
                      {eq.nom}
                    </Text>
                  </View>
                  <Text style={[styles.tdCell, { color: colors.foreground }]}>{eq.joues}</Text>
                  <Text style={[styles.tdCell, { color: colors.green }]}>{eq.victoires}</Text>
                  <Text style={[styles.tdCell, { color: colors.draw }]}>{eq.nuls}</Text>
                  <Text style={[styles.tdCell, { color: colors.red }]}>{eq.defaites}</Text>
                  <Text
                    style={[
                      styles.tdCell,
                      { color: diff > 0 ? colors.green : diff < 0 ? colors.red : colors.draw },
                    ]}
                  >
                    {diff > 0 ? `+${diff}` : diff}
                  </Text>
                  <Text style={[styles.tdPts, { color: colors.navy }]}>{eq.points}</Text>
                  <View style={styles.formeCol}>
                    {formeItems.map((f, i) => <FormeDot key={i} r={f} />)}
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Légende */}
        <View style={styles.legend}>
          <View style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: colors.red }]} />
            <Text style={[styles.legendText, { color: colors.mutedForeground }]}>1er — Qualifié (tête de groupe)</Text>
          </View>
          <View style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: colors.navy }]} />
            <Text style={[styles.legendText, { color: colors.mutedForeground }]}>2e — Qualifié pour les 1/8</Text>
          </View>
        </View>
      </View>

      {/* ─── MATCHS ─── */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Matchs du groupe</Text>
        <View style={[styles.matchsCard, { backgroundColor: colors.card }]}>
          {matchs.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucun match trouvé
              </Text>
            </View>
          ) : (
            matchs.map((m, i) => (
              <View key={m.id}>
                {(i === 0 || matchs[i - 1].matchday !== m.matchday) && m.matchday && (
                  <View style={[styles.matchdayBanner, { backgroundColor: colors.muted }]}>
                    <Text style={[styles.matchdayText, { color: colors.mutedForeground }]}>
                      Journée {m.matchday} · {m.date}
                    </Text>
                  </View>
                )}
                <MatchRow
                  match={m}
                  onPress={() => router.push(`/match/${m.id}` as any)}
                />
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },

  hero: { paddingBottom: 24 },
  backBtn: {
    marginLeft: 16,
    marginBottom: 4,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroBody: { alignItems: "center", paddingTop: 8, gap: 6 },
  heroBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  heroBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 1 },
  heroLetter: { fontSize: 64, fontFamily: "Inter_700Bold", lineHeight: 72 },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  heroCrests: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 16,
    flexWrap: "wrap",
    paddingHorizontal: 16,
  },

  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 10 },

  table: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 12,
  },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  thPos: { width: 26, fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  thTeam: { flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold" },
  thCell: { width: 26, fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center" },
  thForme: { width: 48, fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center" },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  posCol: { width: 26, alignItems: "center" },
  posBubble: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  posNum: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#FFF" },
  posPlain: { fontSize: 12, fontFamily: "Inter_500Medium" },
  teamCol: { flex: 1, flexDirection: "row", alignItems: "center", gap: 7 },
  teamName: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  tdCell: { width: 26, fontSize: 12, fontFamily: "Inter_500Medium", textAlign: "center" },
  tdPts: { width: 26, fontSize: 15, fontFamily: "Inter_700Bold", textAlign: "center" },
  formeCol: { width: 48, flexDirection: "row", justifyContent: "center", gap: 3 },
  formeDot: { width: 9, height: 9, borderRadius: 5 },
  emptyRow: { paddingVertical: 20, alignItems: "center" },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },

  legend: { gap: 6, marginBottom: 4 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 12, fontFamily: "Inter_400Regular" },

  matchsCard: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  matchdayBanner: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  matchdayText: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.3 },
  matchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  matchTeamLeft: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 7 },
  matchTeamRight: { flex: 1, flexDirection: "row", alignItems: "center", gap: 7 },
  matchTeamName: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  matchScore: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 58,
    justifyContent: "center",
  },
  matchScoreNum: { fontSize: 15, fontFamily: "Inter_700Bold" },
  matchScoreSep: { fontSize: 11, fontFamily: "Inter_400Regular" },
  matchScoreLive: { fontSize: 12, fontFamily: "Inter_700Bold" },
  matchTime: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
