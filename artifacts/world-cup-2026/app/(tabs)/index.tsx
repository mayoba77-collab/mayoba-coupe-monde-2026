import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Match, Stats } from "@/constants/data";
import { getMatchs, getNews, getStats, type NewsItem } from "@/services/dataService";
import { FlagBubble } from "@/components/FlagBubble";
import { useColors } from "@/hooks/useColors";

export default function AccueilScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [matchs, setMatchs] = useState<Match[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMatchs(), getStats(), getNews()])
      .then(([m, s, n]) => {
        setMatchs(m);
        setStats(s);
        setNews(n.slice(0, 8));
      })
      .finally(() => setLoading(false));
  }, []);

  const liveMatch = matchs.find((m) => m.enCours);
  const prochainMatch = liveMatch ?? matchs.find((m) => !m.joue && !m.enCours);
  const dernierResultats = matchs.filter((m) => m.joue).slice(-3).reverse();

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = (Platform.OS === "web" ? 34 : insets.bottom) + 90;

  if (loading) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.red} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomInset }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Hero ── */}
      <View style={[styles.hero, { backgroundColor: colors.navy, paddingTop: topInset + 20 }]}>
        <View style={styles.heroBadge}>
          <MaterialCommunityIcons name="trophy" size={14} color={colors.gold} />
          <Text style={[styles.heroBadgeText, { color: colors.gold }]}>FIFA · OFFICIEL</Text>
        </View>
        <Text style={[styles.heroTitle, { color: "#FFFFFF" }]}>
          Coupe du Monde{"\n"}
          <Text style={{ color: colors.gold }}>2026</Text>
        </Text>
        <Text style={[styles.heroSub, { color: "rgba(255,255,255,0.55)" }]}>
          🇺🇸 USA · 🇨🇦 Canada · 🇲🇽 Mexique
        </Text>
        <Text style={[styles.heroDates, { color: "rgba(255,255,255,0.4)" }]}>
          {stats?.dateDebut} — {stats?.dateFin}
        </Text>
        <View style={styles.heroStatsBg}>
          {[
            { icon: "shield-star", val: stats?.totalEquipes, label: "Équipes" },
            { icon: "soccer", val: stats?.totalMatchs, label: "Matchs" },
            { icon: "account-group", val: stats?.totalGroupes, label: "Groupes" },
          ].map((s) => (
            <View key={s.label} style={styles.heroStatItem}>
              <MaterialCommunityIcons name={s.icon as any} size={18} color={colors.gold} />
              <Text style={[styles.heroStatVal, { color: "#FFF" }]}>{s.val}</Text>
              <Text style={[styles.heroStatLabel, { color: "rgba(255,255,255,0.45)" }]}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* ── Live counters ── */}
      <View style={styles.section}>
        <View style={styles.countersRow}>
          {[
            { val: stats?.butsMarques ?? 0, label: "Buts marqués", icon: "soccer", color: colors.red },
            { val: stats?.matchsJoues ?? 0, label: "Matchs joués", icon: "calendar-check", color: colors.green },
            { val: matchs.filter((m) => !m.joue).length, label: "À venir", icon: "clock-outline", color: colors.gold },
          ].map((c) => (
            <View key={c.label} style={[styles.counterCard, { backgroundColor: colors.card }]}>
              <View style={[styles.counterIcon, { backgroundColor: c.color + "18" }]}>
                <MaterialCommunityIcons name={c.icon as any} size={20} color={c.color} />
              </View>
              <Text style={[styles.counterVal, { color: colors.foreground }]}>{c.val}</Text>
              <Text style={[styles.counterLabel, { color: colors.mutedForeground }]}>{c.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* ── Prochain match ── */}
      {prochainMatch && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              {liveMatch ? "En direct" : "Prochain match"}
            </Text>
            <View style={[styles.liveDot, { backgroundColor: liveMatch ? colors.green : colors.red }]}>
              <Text style={styles.liveDotText}>{liveMatch ? "EN DIRECT" : "BIENTÔT"}</Text>
            </View>
          </View>
          <View style={[styles.nextCard, { backgroundColor: colors.navyCard }]}>
            <View style={styles.nextCardBadge}>
              <Text style={[styles.nextCardBadgeText, { color: colors.gold }]}>
                Groupe {prochainMatch.groupe}
              </Text>
            </View>
            <View style={styles.nextTeamsRow}>
              <View style={styles.nextTeam}>
                <FlagBubble flag={prochainMatch.drapeauDomicile} size={60} bg="rgba(255,255,255,0.1)" />
                <Text style={[styles.nextTeamName, { color: "#FFF" }]} numberOfLines={2}>
                  {prochainMatch.domicile}
                </Text>
              </View>
              <View style={styles.nextVs}>
                <Text style={[styles.nextVsText, { color: colors.gold }]}>VS</Text>
              </View>
              <View style={styles.nextTeam}>
                <FlagBubble flag={prochainMatch.drapeauExterieur} size={60} bg="rgba(255,255,255,0.1)" />
                <Text style={[styles.nextTeamName, { color: "#FFF" }]} numberOfLines={2}>
                  {prochainMatch.exterieur}
                </Text>
              </View>
            </View>
            <View style={[styles.nextInfo, { borderTopColor: "rgba(255,255,255,0.08)" }]}>
              <View style={styles.nextInfoItem}>
                <MaterialCommunityIcons name="calendar" size={14} color="rgba(255,255,255,0.4)" />
                <Text style={[styles.nextInfoText, { color: "rgba(255,255,255,0.55)" }]}>
                  {prochainMatch.date}
                </Text>
              </View>
              <View style={styles.nextInfoItem}>
                <MaterialCommunityIcons name="clock-outline" size={14} color="rgba(255,255,255,0.4)" />
                <Text style={[styles.nextInfoText, { color: "rgba(255,255,255,0.55)" }]}>
                  {prochainMatch.heure}
                </Text>
              </View>
              <View style={styles.nextInfoItem}>
                <MaterialCommunityIcons name="map-marker" size={14} color="rgba(255,255,255,0.4)" />
                <Text style={[styles.nextInfoText, { color: "rgba(255,255,255,0.55)" }]}>
                  {prochainMatch.ville}
                </Text>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* ── Derniers résultats ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Derniers résultats</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/resultats")}>
            <Text style={[styles.seeAll, { color: colors.red }]}>Voir tout →</Text>
          </TouchableOpacity>
        </View>
        {dernierResultats.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
            <MaterialCommunityIcons name="soccer" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Aucun résultat pour l'instant
            </Text>
          </View>
        ) : (
          dernierResultats.map((match) => {
            const domWin = (match.scoreDomicile ?? 0) > (match.scoreExterieur ?? 0);
            const extWin = (match.scoreExterieur ?? 0) > (match.scoreDomicile ?? 0);
            return (
              <TouchableOpacity
                key={match.id}
                style={[styles.resultCard, { backgroundColor: colors.card }]}
                onPress={() => router.push(`/match/${match.id}` as any)}
                activeOpacity={0.82}
              >
                <Text style={[styles.resultGroupe, { color: colors.mutedForeground }]}>
                  Groupe {match.groupe} · {match.date}
                </Text>
                <View style={styles.resultRow}>
                  <View style={styles.resultTeamSide}>
                    <FlagBubble flag={match.drapeauDomicile} size={42} bg={colors.muted} />
                    <Text
                      style={[
                        styles.resultTeamName,
                        { color: colors.foreground },
                        domWin && { fontFamily: "Inter_700Bold", color: colors.navy },
                      ]}
                      numberOfLines={2}
                    >
                      {match.domicile}
                    </Text>
                  </View>
                  <View style={[styles.resultScoreBox, { backgroundColor: colors.navy }]}>
                    <Text style={[styles.resultScore, { color: "#FFF" }]}>{match.scoreDomicile}</Text>
                    <Text style={[styles.resultScoreSep, { color: colors.gold }]}>:</Text>
                    <Text style={[styles.resultScore, { color: "#FFF" }]}>{match.scoreExterieur}</Text>
                  </View>
                  <View style={[styles.resultTeamSide, styles.resultTeamRight]}>
                    <FlagBubble flag={match.drapeauExterieur} size={42} bg={colors.muted} />
                    <Text
                      style={[
                        styles.resultTeamName,
                        { color: colors.foreground, textAlign: "right" },
                        extWin && { fontFamily: "Inter_700Bold", color: colors.navy },
                      ]}
                      numberOfLines={2}
                    >
                      {match.exterieur}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* ── Actualités ── */}
      {news.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Actualités</Text>
            <View style={[styles.newsBadge, { backgroundColor: colors.red + "18" }]}>
              <View style={[styles.newsDot, { backgroundColor: colors.red }]} />
              <Text style={[styles.newsBadgeText, { color: colors.red }]}>EN DIRECT</Text>
            </View>
          </View>

          {news.map((article, idx) => (
            <TouchableOpacity
              key={idx}
              style={[
                styles.newsCard,
                { backgroundColor: colors.card },
                idx < news.length - 1 && styles.newsCardGap,
              ]}
              onPress={() => Linking.openURL(article.url)}
              activeOpacity={0.82}
            >
              <View style={styles.newsCardBody}>
                <View style={[styles.newsSourceRow]}>
                  <View style={[styles.newsSourceDot, { backgroundColor: colors.red }]} />
                  <Text style={[styles.newsSource, { color: colors.red }]} numberOfLines={1}>
                    {article.source}
                  </Text>
                  {article.date ? (
                    <>
                      <Text style={[styles.newsDotSep, { color: colors.mutedForeground }]}>·</Text>
                      <Text style={[styles.newsDate, { color: colors.mutedForeground }]}>
                        {article.date}
                      </Text>
                    </>
                  ) : null}
                </View>
                <Text
                  style={[styles.newsTitle, { color: colors.foreground }]}
                  numberOfLines={3}
                >
                  {article.titre}
                </Text>
              </View>
              <MaterialCommunityIcons
                name="arrow-right"
                size={18}
                color={colors.mutedForeground}
                style={styles.newsArrow}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },

  // Hero
  hero: { paddingHorizontal: 20, paddingBottom: 28 },
  heroBadge: {
    flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 14,
    alignSelf: "flex-start", backgroundColor: "rgba(244,185,66,0.15)",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  heroBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  heroTitle: { fontSize: 36, fontFamily: "Inter_700Bold", lineHeight: 42, marginBottom: 8 },
  heroSub: { fontSize: 14, fontFamily: "Inter_500Medium", marginBottom: 4 },
  heroDates: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 24 },
  heroStatsBg: {
    flexDirection: "row", backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 16, paddingVertical: 16, paddingHorizontal: 8,
  },
  heroStatItem: { flex: 1, alignItems: "center", gap: 4 },
  heroStatVal: { fontSize: 22, fontFamily: "Inter_700Bold" },
  heroStatLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },

  // Layout
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sectionTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  seeAll: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  liveDot: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  liveDotText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 0.5 },

  // Counters
  countersRow: { flexDirection: "row", gap: 10 },
  counterCard: {
    flex: 1, borderRadius: 16, padding: 14, alignItems: "center", gap: 6,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  counterIcon: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  counterVal: { fontSize: 22, fontFamily: "Inter_700Bold" },
  counterLabel: { fontSize: 10, fontFamily: "Inter_500Medium", textAlign: "center" },

  // Next match
  nextCard: {
    borderRadius: 20, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 12, elevation: 6,
  },
  nextCardBadge: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  nextCardBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  nextTeamsRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 20 },
  nextTeam: { flex: 1, alignItems: "center", gap: 10 },
  nextTeamName: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  nextVs: { paddingHorizontal: 16 },
  nextVsText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  nextInfo: {
    flexDirection: "row", justifyContent: "space-around",
    borderTopWidth: 1, paddingVertical: 12, paddingHorizontal: 16,
  },
  nextInfoItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  nextInfoText: { fontSize: 12, fontFamily: "Inter_400Regular" },

  // Results
  emptyCard: { borderRadius: 16, padding: 24, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  resultCard: {
    borderRadius: 16, padding: 14, marginBottom: 10,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  resultGroupe: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 12 },
  resultRow: { flexDirection: "row", alignItems: "center" },
  resultTeamSide: { flex: 1, alignItems: "center", gap: 8 },
  resultTeamRight: {},
  resultTeamName: { fontSize: 12, fontFamily: "Inter_500Medium", textAlign: "center" },
  resultScoreBox: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, marginHorizontal: 8, gap: 6,
  },
  resultScore: { fontSize: 20, fontFamily: "Inter_700Bold" },
  resultScoreSep: { fontSize: 16, fontFamily: "Inter_700Bold" },

  // News
  newsBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  newsDot: { width: 6, height: 6, borderRadius: 3 },
  newsBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  newsCard: {
    borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  newsCardGap: { marginBottom: 8 },
  newsCardBody: { flex: 1, gap: 6 },
  newsSourceRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  newsSourceDot: { width: 5, height: 5, borderRadius: 2.5 },
  newsSource: { fontSize: 11, fontFamily: "Inter_700Bold" },
  newsDotSep: { fontSize: 11 },
  newsDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  newsTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  newsArrow: { marginLeft: 10 },
});
