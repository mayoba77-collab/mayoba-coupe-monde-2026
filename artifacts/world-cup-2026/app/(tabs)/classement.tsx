import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import type { EquipeClassement } from "@/constants/data";
import { groupes } from "@/constants/data";
import { FlagBubble } from "@/components/FlagBubble";
import { getClassementGroupe } from "@/services/dataService";
import { useColors } from "@/hooks/useColors";

export default function ClassementScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [groupeActif, setGroupeActif] = useState<string>("A");
  const [equipes, setEquipes] = useState<EquipeClassement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getClassementGroupe(groupeActif)
      .then(setEquipes)
      .finally(() => setLoading(false));
  }, [groupeActif]);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = (Platform.OS === "web" ? 34 : insets.bottom) + 90;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Classement</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>Phase de groupes</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={groupes}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.groupSelector}
          renderItem={({ item }) => {
            const active = groupeActif === item;
            return (
              <TouchableOpacity
                style={[
                  styles.groupBtn,
                  {
                    backgroundColor: active ? colors.red : colors.card,
                    shadowColor: active ? colors.red : "#000",
                    shadowOffset: { width: 0, height: active ? 4 : 1 },
                    shadowOpacity: active ? 0.3 : 0.06,
                    shadowRadius: active ? 8 : 3,
                    elevation: active ? 5 : 1,
                  },
                ]}
                onPress={() => setGroupeActif(item)}
              >
                <Text style={[styles.groupBtnLabel, { color: active ? "rgba(255,255,255,0.6)" : colors.mutedForeground }]}>
                  Gr.
                </Text>
                <Text style={[styles.groupBtnLetter, { color: active ? "#FFF" : colors.foreground }]}>
                  {item}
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
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: bottomInset }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.table,
              { backgroundColor: colors.card, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
            ]}
          >
            {/* En-tête */}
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

            {equipes.map((eq, index) => {
              const diff = eq.buts - eq.butsEncaisses;
              const isQ1 = index === 0;
              const isQ2 = index === 1;
              const formeItems = eq.forme ? eq.forme.split(",").filter(Boolean).slice(-3) : [];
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
                    <FlagBubble flag={eq.crest || eq.drapeau} size={28} bg={colors.muted} />
                    <Text
                      style={[styles.teamName, { color: colors.foreground }, isQ1 && { fontFamily: "Inter_700Bold" }]}
                      numberOfLines={1}
                    >
                      {eq.nom}
                    </Text>
                  </View>
                  <Text style={[styles.tdCell, { color: colors.foreground }]}>{eq.joues}</Text>
                  <Text style={[styles.tdCell, { color: colors.green }]}>{eq.victoires}</Text>
                  <Text style={[styles.tdCell, { color: colors.draw }]}>{eq.nuls}</Text>
                  <Text style={[styles.tdCell, { color: colors.red }]}>{eq.defaites}</Text>
                  <Text style={[styles.tdCell, { color: diff > 0 ? colors.green : diff < 0 ? colors.red : colors.draw }]}>
                    {diff > 0 ? `+${diff}` : diff}
                  </Text>
                  <Text style={[styles.tdPts, { color: colors.navy }]}>{eq.points}</Text>
                  <View style={styles.formeCol}>
                    {formeItems.map((f, i) => (
                      <View
                        key={i}
                        style={[
                          styles.formeDot,
                          {
                            backgroundColor:
                              f === "W" ? colors.green :
                              f === "L" ? colors.red :
                              colors.draw,
                          },
                        ]}
                      />
                    ))}
                  </View>
                </View>
              );
            })}
          </View>

          {/* Bouton groupe complet */}
          <TouchableOpacity
            style={[styles.groupeLink, { backgroundColor: colors.navy }]}
            onPress={() => router.push(`/groupe/${groupeActif}` as any)}
            activeOpacity={0.82}
          >
            <MaterialCommunityIcons name="table-eye" size={16} color={colors.gold} />
            <Text style={[styles.groupeLinkText, { color: "#FFF" }]}>
              Voir le groupe {groupeActif} complet
            </Text>
            <MaterialCommunityIcons name="arrow-right" size={15} color="rgba(255,255,255,0.45)" />
          </TouchableOpacity>

          {/* Légende */}
          <View style={styles.legend}>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: colors.red }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                1er — Qualifié (tête de groupe)
              </Text>
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: colors.navy }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                2e — Qualifié pour les 1/8 de finale
              </Text>
            </View>
          </View>

          {/* Abréviations */}
          <View style={[styles.abrevCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.abrevTitle, { color: colors.foreground }]}>Abréviations</Text>
            <View style={styles.abrevGrid}>
              {[
                ["J", "Matchs joués"],
                ["V", "Victoires"],
                ["N", "Matchs nuls"],
                ["D", "Défaites"],
                ["DB", "Diff. de buts"],
                ["Pts", "Points"],
              ].map(([k, v]) => (
                <View key={k} style={styles.abrevItem}>
                  <Text style={[styles.abrevKey, { color: colors.navy }]}>{k}</Text>
                  <Text style={[styles.abrevVal, { color: colors.mutedForeground }]}>{v}</Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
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
  groupSelector: { gap: 10, paddingBottom: 14, paddingRight: 4 },
  groupBtn: { width: 50, height: 56, borderRadius: 14, alignItems: "center", justifyContent: "center", gap: 2 },
  groupBtnLabel: { fontSize: 9, fontFamily: "Inter_400Regular" },
  groupBtnLetter: { fontSize: 18, fontFamily: "Inter_700Bold" },
  table: { borderRadius: 20, overflow: "hidden", marginBottom: 14 },
  tableHead: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12 },
  thPos: { width: 28, fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  thTeam: { flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold" },
  thCell: { width: 28, fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center" },
  tableRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1 },
  posCol: { width: 28, alignItems: "center" },
  posBubble: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  posNum: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#FFF" },
  posPlain: { fontSize: 13, fontFamily: "Inter_500Medium" },
  teamCol: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  teamName: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  tdCell: { width: 28, fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "center" },
  tdPts: { width: 28, fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "center" },
  thForme: { width: 52, fontSize: 11, fontFamily: "Inter_500Medium", textAlign: "center" },
  formeCol: { width: 52, flexDirection: "row", justifyContent: "center", gap: 3 },
  formeDot: { width: 10, height: 10, borderRadius: 5 },
  groupeLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    marginBottom: 14,
  },
  groupeLinkText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  legend: { gap: 8, marginBottom: 14 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  abrevCard: { borderRadius: 16, padding: 14, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  abrevTitle: { fontSize: 13, fontFamily: "Inter_700Bold", marginBottom: 10 },
  abrevGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  abrevItem: { flexDirection: "row", alignItems: "center", gap: 4, minWidth: "30%" },
  abrevKey: { fontSize: 12, fontFamily: "Inter_700Bold" },
  abrevVal: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
