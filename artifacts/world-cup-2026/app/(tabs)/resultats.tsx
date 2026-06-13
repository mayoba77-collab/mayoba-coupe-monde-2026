import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Match } from "@/constants/data";
import { groupes } from "@/constants/data";
import { getResultats } from "@/services/dataService";
import { FlagBubble } from "@/components/FlagBubble";
import { useColors } from "@/hooks/useColors";

export default function ResultatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [groupeActif, setGroupeActif] = useState<string>("Tous");
  const [allResultats, setAllResultats] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getResultats()
      .then(setAllResultats)
      .finally(() => setLoading(false));
  }, []);

  const filtres = ["Tous", ...groupes];
  const resultats =
    groupeActif === "Tous"
      ? allResultats
      : allResultats.filter((m) => m.groupe === groupeActif);

  const totalButs = resultats.reduce(
    (acc, m) => acc + (m.scoreDomicile ?? 0) + (m.scoreExterieur ?? 0),
    0
  );

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = (Platform.OS === "web" ? 34 : insets.bottom) + 90;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Résultats</Text>
        {!loading && (
          <View style={styles.headerStats}>
            <View style={[styles.miniStat, { backgroundColor: colors.green + "18" }]}>
              <MaterialCommunityIcons name="check-circle" size={14} color={colors.green} />
              <Text style={[styles.miniStatText, { color: colors.green }]}>
                {resultats.length} matchs joués
              </Text>
            </View>
            <View style={[styles.miniStat, { backgroundColor: colors.red + "18" }]}>
              <MaterialCommunityIcons name="soccer" size={14} color={colors.red} />
              <Text style={[styles.miniStatText, { color: colors.red }]}>{totalButs} buts</Text>
            </View>
          </View>
        )}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filtres}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.filtres}
          renderItem={({ item }) => {
            const active = groupeActif === item;
            return (
              <TouchableOpacity
                style={[
                  styles.filtrePill,
                  {
                    backgroundColor: active ? colors.red : colors.card,
                    shadowColor: active ? colors.red : "#000",
                    shadowOffset: { width: 0, height: active ? 3 : 1 },
                    shadowOpacity: active ? 0.25 : 0.06,
                    shadowRadius: active ? 6 : 3,
                    elevation: active ? 4 : 1,
                  },
                ]}
                onPress={() => setGroupeActif(item)}
              >
                <Text style={[styles.filtrePillText, { color: active ? "#FFF" : colors.mutedForeground }]}>
                  {item === "Tous" ? "Tous" : `Gr. ${item}`}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.red} />
        </View>
      ) : (
        <FlatList
          data={resultats}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottomInset }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="soccer" size={52} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucun résultat dans ce groupe
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const domWin = (item.scoreDomicile ?? 0) > (item.scoreExterieur ?? 0);
            const extWin = (item.scoreExterieur ?? 0) > (item.scoreDomicile ?? 0);
            const nul = item.scoreDomicile === item.scoreExterieur;
            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push(`/match/${item.id}` as any)}
                style={[
                  styles.card,
                  { backgroundColor: colors.card, shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3 },
                ]}
              >
                <View style={[styles.cardStrip, { backgroundColor: colors.navy }]}>
                  <View style={[styles.groupBadge, { backgroundColor: colors.red }]}>
                    <Text style={styles.groupBadgeText}>Gr. {item.groupe}</Text>
                  </View>
                  {item.enCours ? (
                    <View style={[styles.finiBadge, { backgroundColor: "rgba(0,135,90,0.25)" }]}>
                      <View style={[styles.liveDot, { backgroundColor: colors.green }]} />
                      <Text style={[styles.finiText, { color: colors.green }]}>EN DIRECT</Text>
                    </View>
                  ) : (
                    <View style={[styles.finiBadge, { backgroundColor: "rgba(0,135,90,0.25)" }]}>
                      <MaterialCommunityIcons name="check" size={11} color={colors.green} />
                      <Text style={[styles.finiText, { color: colors.green }]}>Terminé</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardBody}>
                  <View style={styles.teamSide}>
                    <FlagBubble flag={item.drapeauDomicile} size={60} bg={domWin ? colors.navy + "18" : colors.muted} />
                    <Text
                      style={[styles.teamName, { color: colors.foreground }, domWin && { fontFamily: "Inter_700Bold" }]}
                      numberOfLines={2}
                    >
                      {item.domicile}
                    </Text>
                    {domWin && (
                      <View style={[styles.winnerPill, { backgroundColor: colors.gold }]}>
                        <MaterialCommunityIcons name="trophy" size={10} color={colors.navy} />
                        <Text style={[styles.winnerText, { color: colors.navy }]}>Vainqueur</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.scoreArea}>
                    <View style={[styles.scoreBox, { backgroundColor: colors.navy }]}>
                      <Text style={[styles.scoreNum, { color: domWin ? colors.gold : "#FFF" }]}>
                        {item.scoreDomicile}
                      </Text>
                      <Text style={[styles.scoreDash, { color: "rgba(255,255,255,0.3)" }]}>—</Text>
                      <Text style={[styles.scoreNum, { color: extWin ? colors.gold : "#FFF" }]}>
                        {item.scoreExterieur}
                      </Text>
                    </View>
                    {nul && (
                      <Text style={[styles.drawLabel, { color: colors.mutedForeground }]}>Nul</Text>
                    )}
                  </View>
                  <View style={[styles.teamSide, styles.teamRight]}>
                    <FlagBubble flag={item.drapeauExterieur} size={60} bg={extWin ? colors.navy + "18" : colors.muted} />
                    <Text
                      style={[styles.teamName, { color: colors.foreground, textAlign: "right" }, extWin && { fontFamily: "Inter_700Bold" }]}
                      numberOfLines={2}
                    >
                      {item.exterieur}
                    </Text>
                    {extWin && (
                      <View style={[styles.winnerPill, { backgroundColor: colors.gold }]}>
                        <MaterialCommunityIcons name="trophy" size={10} color={colors.navy} />
                        <Text style={[styles.winnerText, { color: colors.navy }]}>Vainqueur</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={[styles.cardFoot, { borderTopColor: colors.border }]}>
                  <View style={styles.footItem}>
                    <MaterialCommunityIcons name="calendar" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.footText, { color: colors.mutedForeground }]}>{item.date}</Text>
                  </View>
                  <View style={styles.footItem}>
                    <MaterialCommunityIcons name="map-marker-outline" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.footText, { color: colors.mutedForeground }]}>{item.stade}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 16, paddingBottom: 4 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 10 },
  headerStats: { flexDirection: "row", gap: 8, marginBottom: 14 },
  miniStat: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  miniStatText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  filtres: { gap: 8, paddingBottom: 14, paddingRight: 4 },
  filtrePill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24 },
  filtrePillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  card: { borderRadius: 20, marginBottom: 14, overflow: "hidden" },
  cardStrip: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 10 },
  groupBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  groupBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 0.3 },
  finiBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  finiText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  cardBody: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 20 },
  teamSide: { flex: 1, alignItems: "center", gap: 8 },
  teamRight: {},
  teamName: { fontSize: 12, fontFamily: "Inter_500Medium", textAlign: "center" },
  winnerPill: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  winnerText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  scoreArea: { alignItems: "center", gap: 4, paddingHorizontal: 6 },
  scoreBox: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, gap: 8 },
  scoreNum: { fontSize: 24, fontFamily: "Inter_700Bold" },
  scoreDash: { fontSize: 18, fontFamily: "Inter_400Regular" },
  drawLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  cardFoot: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 10 },
  footItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  footText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 70, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
