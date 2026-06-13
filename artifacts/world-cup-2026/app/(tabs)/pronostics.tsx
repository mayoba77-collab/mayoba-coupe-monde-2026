import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FlagBubble } from "@/components/FlagBubble";
import type { Match } from "@/constants/data";
import { getMatchs } from "@/services/dataService";
import {
  type Pronostic,
  deletePronostic,
  getAllPronostics,
  savePronostic,
} from "@/services/pronosticsService";
import { useColors } from "@/hooks/useColors";

interface CardState {
  domInput: string;
  extInput: string;
  saved: Pronostic | null;
  editing: boolean;
  saving: boolean;
}

function PronosticCard({
  match,
  initialSaved,
  onSaved,
}: {
  match: Match;
  initialSaved: Pronostic | null;
  onSaved: (p: Pronostic | null) => void;
}) {
  const colors = useColors();
  const domRef = useRef<TextInput>(null);
  const extRef = useRef<TextInput>(null);

  const [state, setState] = useState<CardState>({
    domInput: initialSaved !== null ? String(initialSaved.scoreDomicile) : "",
    extInput: initialSaved !== null ? String(initialSaved.scoreExterieur) : "",
    saved: initialSaved,
    editing: initialSaved === null,
    saving: false,
  });

  const hasSaved = state.saved !== null;
  const isEditing = state.editing;

  const canSave =
    state.domInput.trim() !== "" &&
    state.extInput.trim() !== "" &&
    !isNaN(Number(state.domInput)) &&
    !isNaN(Number(state.extInput)) &&
    Number(state.domInput) >= 0 &&
    Number(state.extInput) >= 0;

  async function handleSave() {
    if (!canSave) return;
    setState((s) => ({ ...s, saving: true }));
    const dom = Number(state.domInput);
    const ext = Number(state.extInput);
    await savePronostic(match.id, dom, ext);
    const updated: Pronostic = {
      matchId: match.id,
      scoreDomicile: dom,
      scoreExterieur: ext,
      savedAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, saved: updated, editing: false, saving: false }));
    onSaved(updated);
  }

  async function handleDelete() {
    Alert.alert(
      "Supprimer le pronostic",
      "Voulez-vous supprimer votre pronostic pour ce match ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await deletePronostic(match.id);
            setState({
              domInput: "",
              extInput: "",
              saved: null,
              editing: true,
              saving: false,
            });
            onSaved(null);
          },
        },
      ]
    );
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.07,
          shadowRadius: 10,
          elevation: 3,
          borderWidth: hasSaved && !isEditing ? 1.5 : 0,
          borderColor: hasSaved && !isEditing ? colors.green + "60" : "transparent",
        },
      ]}
    >
      {/* Bande supérieure */}
      <View style={[styles.strip, { backgroundColor: colors.navy }]}>
        <View style={[styles.groupBadge, { backgroundColor: colors.red }]}>
          <Text style={styles.groupBadgeText}>Gr. {match.groupe}</Text>
        </View>
        <View style={styles.stripRight}>
          <MaterialCommunityIcons name="calendar" size={12} color="rgba(255,255,255,0.45)" />
          <Text style={[styles.stripDate, { color: "rgba(255,255,255,0.6)" }]}>
            {match.date} · {match.heure}
          </Text>
        </View>
      </View>

      {/* Équipes + saisie */}
      <View style={styles.body}>
        {/* Domicile */}
        <View style={styles.teamSide}>
          <FlagBubble flag={match.drapeauDomicile} size={48} bg={colors.muted} />
          <Text style={[styles.teamName, { color: colors.foreground }]} numberOfLines={2}>
            {match.domicile}
          </Text>
        </View>

        {/* Score */}
        {isEditing ? (
          <View style={styles.inputZone}>
            <TextInput
              ref={domRef}
              style={[
                styles.scoreInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderColor: state.domInput !== "" ? colors.navy : colors.border,
                },
              ]}
              value={state.domInput}
              onChangeText={(v) => setState((s) => ({ ...s, domInput: v.replace(/[^0-9]/g, "") }))}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="next"
              onSubmitEditing={() => extRef.current?.focus()}
              selectTextOnFocus
            />
            <Text style={[styles.colonSep, { color: colors.mutedForeground }]}>:</Text>
            <TextInput
              ref={extRef}
              style={[
                styles.scoreInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderColor: state.extInput !== "" ? colors.navy : colors.border,
                },
              ]}
              value={state.extInput}
              onChangeText={(v) => setState((s) => ({ ...s, extInput: v.replace(/[^0-9]/g, "") }))}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="0"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="done"
              selectTextOnFocus
            />
          </View>
        ) : (
          <View style={[styles.savedScore, { backgroundColor: colors.navy }]}>
            <Text style={[styles.savedScoreText, { color: colors.gold }]}>
              {state.saved!.scoreDomicile}
            </Text>
            <Text style={[styles.savedScoreSep, { color: "rgba(255,255,255,0.4)" }]}>:</Text>
            <Text style={[styles.savedScoreText, { color: colors.gold }]}>
              {state.saved!.scoreExterieur}
            </Text>
          </View>
        )}

        {/* Extérieur */}
        <View style={[styles.teamSide, styles.teamRight]}>
          <FlagBubble flag={match.drapeauExterieur} size={48} bg={colors.muted} />
          <Text style={[styles.teamName, { color: colors.foreground, textAlign: "right" }]} numberOfLines={2}>
            {match.exterieur}
          </Text>
        </View>
      </View>

      {/* Boutons */}
      {isEditing ? (
        <TouchableOpacity
          style={[
            styles.saveBtn,
            {
              backgroundColor: canSave ? colors.red : colors.muted,
              opacity: state.saving ? 0.7 : 1,
            },
          ]}
          onPress={handleSave}
          disabled={!canSave || state.saving}
          activeOpacity={0.8}
        >
          {state.saving ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <MaterialCommunityIcons
                name="content-save"
                size={16}
                color={canSave ? "#FFF" : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.saveBtnText,
                  { color: canSave ? "#FFF" : colors.mutedForeground },
                ]}
              >
                Enregistrer le pronostic
              </Text>
            </>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.actionRow}>
          <View style={[styles.savedBadge, { backgroundColor: colors.green + "18" }]}>
            <MaterialCommunityIcons name="check-circle" size={14} color={colors.green} />
            <Text style={[styles.savedBadgeText, { color: colors.green }]}>Pronostic enregistré</Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.editBtn, { backgroundColor: colors.muted }]}
              onPress={() => setState((s) => ({ ...s, editing: true }))}
            >
              <MaterialCommunityIcons name="pencil" size={14} color={colors.navy} />
              <Text style={[styles.editBtnText, { color: colors.navy }]}>Modifier</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.deleteBtn, { backgroundColor: colors.red + "15" }]}
              onPress={handleDelete}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={14} color={colors.red} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

export default function PronosticsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [matchs, setMatchs] = useState<Match[]>([]);
  const [pronostics, setPronostics] = useState<Record<string, Pronostic | null>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMatchs(), getAllPronostics()]).then(([allMatchs, allPron]) => {
      const upcoming = allMatchs.filter((m) => !m.joue && !m.enCours);
      setMatchs(upcoming);
      const map: Record<string, Pronostic | null> = {};
      for (const m of upcoming) {
        map[m.id] = allPron[m.id] ?? null;
      }
      setPronostics(map);
      setLoading(false);
    });
  }, []);

  const handleSaved = useCallback((matchId: string, p: Pronostic | null) => {
    setPronostics((prev) => ({ ...prev, [matchId]: p }));
  }, []);

  const savedCount = Object.values(pronostics).filter(Boolean).length;
  const totalCount = matchs.length;

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = (Platform.OS === "web" ? 34 : insets.bottom) + 90;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={bottomInset}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topInset + 16, backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Pronostics</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          Prédisez les scores des matchs à venir
        </Text>

        {/* Bouton classement pronostiqueurs */}
        <TouchableOpacity
          style={[styles.rankingLink, { backgroundColor: colors.navy }]}
          onPress={() => router.push("/classement-pronos" as any)}
          activeOpacity={0.82}
        >
          <MaterialCommunityIcons name="trophy" size={16} color={colors.gold} />
          <Text style={[styles.rankingLinkText, { color: "#FFF" }]}>
            Classement des pronostiqueurs
          </Text>
          <MaterialCommunityIcons name="arrow-right" size={15} color="rgba(255,255,255,0.45)" />
        </TouchableOpacity>

        {/* Progress */}
        {!loading && totalCount > 0 && (
          <View style={[styles.progressCard, { backgroundColor: colors.card }]}>
            <View style={styles.progressTop}>
              <View style={styles.progressLeft}>
                <Text style={[styles.progressCount, { color: colors.foreground }]}>
                  {savedCount}
                  <Text style={[styles.progressTotal, { color: colors.mutedForeground }]}>
                    /{totalCount}
                  </Text>
                </Text>
                <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
                  pronostics enregistrés
                </Text>
              </View>
              <View style={styles.progressRight}>
                <MaterialCommunityIcons name="bullseye-arrow" size={28} color={colors.red} />
              </View>
            </View>
            <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.red,
                    width: `${(savedCount / totalCount) * 100}%`,
                  },
                ]}
              />
            </View>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.red} />
        </View>
      ) : (
        <FlatList
          data={matchs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: bottomInset,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={52} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Aucun match à venir
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <PronosticCard
              match={item}
              initialSaved={pronostics[item.id] ?? null}
              onSaved={(p) => handleSaved(item.id, p)}
            />
          )}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 2 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 14 },

  progressCard: {
    borderRadius: 16,
    padding: 14,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  progressTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  progressLeft: { gap: 2 },
  progressCount: { fontSize: 28, fontFamily: "Inter_700Bold" },
  progressTotal: { fontSize: 18, fontFamily: "Inter_400Regular" },
  progressLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  progressRight: {},
  progressBar: { height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },

  rankingLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    marginBottom: 12,
  },
  rankingLinkText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },

  card: {
    borderRadius: 20,
    marginBottom: 14,
    overflow: "hidden",
  },
  strip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  groupBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  groupBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#FFF", letterSpacing: 0.3 },
  stripRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  stripDate: { fontSize: 11, fontFamily: "Inter_400Regular" },

  body: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 18,
  },
  teamSide: { flex: 1, alignItems: "center", gap: 8 },
  teamRight: {},
  teamName: { fontSize: 12, fontFamily: "Inter_600SemiBold", textAlign: "center" },

  inputZone: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 4 },
  scoreInput: {
    width: 48,
    height: 52,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  colonSep: { fontSize: 22, fontFamily: "Inter_700Bold" },

  savedScore: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 8,
    marginHorizontal: 4,
  },
  savedScoreText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  savedScoreSep: { fontSize: 16, fontFamily: "Inter_400Regular" },

  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 14,
    paddingVertical: 13,
    borderRadius: 14,
  },
  saveBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  savedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  savedBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  actionButtons: { flexDirection: "row", alignItems: "center", gap: 8 },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { alignItems: "center", paddingTop: 70, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
