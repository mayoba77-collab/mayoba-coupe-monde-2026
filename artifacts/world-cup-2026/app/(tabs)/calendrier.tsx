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
import { getMatchsAVenir } from "@/services/dataService";
import { FlagBubble } from "@/components/FlagBubble";
import { useColors } from "@/hooks/useColors";

export default function CalendrierScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [groupeActif, setGroupeActif] = useState<string>("Tous");
  const [allMatchs, setAllMatchs] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMatchsAVenir()
      .then(setAllMatchs)
      .finally(() => setLoading(false));
  }, []);

  const filtres = ["Tous", ...groupes];
  const matchsFiltres =
    groupeActif === "Tous"
      ? allMatchs
      : allMatchs.filter((m) => m.groupe === groupeActif);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = (Platform.OS === "web" ? 34 : insets.bottom) + 90;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Calendrier</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          {loading ? "Chargement…" : `${matchsFiltres.length} match${matchsFiltres.length > 1 ? "s" : ""} à venir`}
        </Text>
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
          data={matchsFiltres}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottomInset }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={52} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucun match à venir dans ce groupe
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push(`/match/${item.id}` as any)}
              style={[
                styles.card,
                { backgroundColor: colors.card, shadowColor: "#000", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3 },
              ]}
            >
              <View style={[styles.cardStrip, { backgroundColor: colors.navy }]}>
                <View style={styles.cardStripLeft}>
                  <View style={[styles.groupBadge, { backgroundColor: colors.red }]}>
                    <Text style={styles.groupBadgeText}>Gr. {item.groupe}</Text>
                  </View>
                  <Text style={[styles.stripStade, { color: "rgba(255,255,255,0.55)" }]}>{item.stade}</Text>
                </View>
                <View style={styles.cardStripRight}>
                  <MaterialCommunityIcons name="clock-outline" size={13} color="rgba(255,255,255,0.5)" />
                  <Text style={[styles.stripTime, { color: "rgba(255,255,255,0.7)" }]}>{item.heure}</Text>
                </View>
              </View>
              <View style={styles.teamsRow}>
                <View style={styles.teamCol}>
                  <FlagBubble flag={item.drapeauDomicile} size={58} bg={colors.muted} />
                  <Text style={[styles.teamName, { color: colors.foreground }]} numberOfLines={2}>
                    {item.domicile}
                  </Text>
                </View>
                <View style={styles.vsCol}>
                  <View style={[styles.vsBubble, { backgroundColor: colors.muted }]}>
                    <Text style={[styles.vsText, { color: colors.navy }]}>VS</Text>
                  </View>
                </View>
                <View style={styles.teamCol}>
                  <FlagBubble flag={item.drapeauExterieur} size={58} bg={colors.muted} />
                  <Text style={[styles.teamName, { color: colors.foreground }]} numberOfLines={2}>
                    {item.exterieur}
                  </Text>
                </View>
              </View>
              <View style={[styles.cardBottom, { borderTopColor: colors.border }]}>
                <View style={styles.infoItem}>
                  <MaterialCommunityIcons name="calendar-month-outline" size={14} color={colors.mutedForeground} />
                  <Text style={[styles.infoText, { color: colors.mutedForeground }]}>{item.date}</Text>
                </View>
                <View style={styles.infoItem}>
                  <MaterialCommunityIcons name="map-marker-outline" size={14} color={colors.mutedForeground} />
                  <Text style={[styles.infoText, { color: colors.mutedForeground }]}>{item.ville}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 16, paddingBottom: 4 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 2 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 14 },
  filtres: { gap: 8, paddingBottom: 14, paddingRight: 4 },
  filtrePill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 24 },
  filtrePillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  card: { borderRadius: 20, marginBottom: 14, overflow: "hidden" },
  cardStrip: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 10 },
  cardStripLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardStripRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  groupBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  groupBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 0.3 },
  stripStade: { fontSize: 11, fontFamily: "Inter_400Regular" },
  stripTime: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  teamsRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 20 },
  teamCol: { flex: 1, alignItems: "center", gap: 10 },
  teamName: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  vsCol: { alignItems: "center", paddingHorizontal: 8 },
  vsBubble: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  vsText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 10 },
  infoItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  infoText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 70, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
