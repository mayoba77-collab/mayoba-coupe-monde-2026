import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import type { JoueurScore } from "@/services/rankingService";
import { getScoreboard } from "@/services/rankingService";
import { addJoueur, removeJoueur } from "@/services/pronosticsService";

const AVATARS = ["🙋", "👦", "👧", "🧑", "👨", "👩", "🧔", "🙍", "🏃", "⚽", "🎯", "🏆", "🦁", "🐯", "🦊", "🐧"];

function PodiumBlock({
  score,
  rank,
}: {
  score: JoueurScore;
  rank: 1 | 2 | 3;
}) {
  const colors = useColors();
  const heights = { 1: 100, 2: 76, 3: 60 };
  const podiumColors = {
    1: colors.gold,
    2: "#B0B8C8",
    3: "#CD7F32",
  };
  const podiumBg = {
    1: colors.gold + "18",
    2: "#B0B8C820",
    3: "#CD7F3220",
  };

  return (
    <View style={[styles.podiumBlock, rank === 1 && styles.podiumCenter]}>
      {/* Avatar + nom */}
      <View style={styles.podiumTop}>
        {rank === 1 && (
          <Text style={styles.crownEmoji}>👑</Text>
        )}
        <View
          style={[
            styles.podiumAvatar,
            { backgroundColor: podiumBg[rank], borderColor: podiumColors[rank] },
          ]}
        >
          <Text style={[styles.podiumAvatarEmoji, rank === 1 && { fontSize: 34 }]}>
            {score.joueur.avatar}
          </Text>
        </View>
        <Text style={[styles.podiumName, { color: colors.foreground }]} numberOfLines={1}>
          {score.joueur.nom}
        </Text>
        <Text style={[styles.podiumPts, { color: podiumColors[rank] }]}>
          {score.points} pt{score.points !== 1 ? "s" : ""}
        </Text>
      </View>

      {/* Socle */}
      <View
        style={[
          styles.podiumBase,
          { height: heights[rank], backgroundColor: podiumColors[rank] + "30", borderColor: podiumColors[rank] + "80" },
        ]}
      >
        <Text style={[styles.podiumRank, { color: podiumColors[rank] }]}>{rank}</Text>
      </View>
    </View>
  );
}

function ScoreRow({
  score,
  rank,
  onDelete,
}: {
  score: JoueurScore;
  rank: number;
  onDelete?: () => void;
}) {
  const colors = useColors();
  const isTop3 = rank <= 3;
  const podiumColors = ["", colors.gold, "#B0B8C8", "#CD7F32"];
  const rankColor = isTop3 ? podiumColors[rank] : colors.mutedForeground;

  return (
    <View
      style={[
        styles.scoreRow,
        { borderBottomColor: colors.border },
        rank === 1 && { backgroundColor: colors.gold + "08" },
      ]}
    >
      {/* Rang */}
      <View style={styles.rankCol}>
        {isTop3 ? (
          <View style={[styles.rankBubble, { backgroundColor: podiumColors[rank] + "25", borderColor: podiumColors[rank] + "60" }]}>
            <Text style={[styles.rankBubbleText, { color: podiumColors[rank] }]}>{rank}</Text>
          </View>
        ) : (
          <Text style={[styles.rankPlain, { color: colors.mutedForeground }]}>{rank}</Text>
        )}
      </View>

      {/* Avatar + nom */}
      <View style={styles.playerCol}>
        <Text style={styles.avatarEmoji}>{score.joueur.avatar}</Text>
        <View style={styles.playerInfo}>
          <Text style={[styles.playerName, { color: colors.foreground }]} numberOfLines={1}>
            {score.joueur.nom}
          </Text>
          <View style={styles.playerStats}>
            <View style={[styles.statChip, { backgroundColor: colors.green + "18" }]}>
              <Text style={[styles.statChipText, { color: colors.green }]}>
                🎯 {score.exact} exact{score.exact !== 1 ? "s" : ""}
              </Text>
            </View>
            <View style={[styles.statChip, { backgroundColor: colors.navy + "15" }]}>
              <Text style={[styles.statChipText, { color: colors.navy }]}>
                ✓ {score.bonResultat} résultat{score.bonResultat !== 1 ? "s" : ""}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Points */}
      <View style={styles.ptsCol}>
        <Text style={[styles.ptsNum, { color: rankColor }]}>{score.points}</Text>
        <Text style={[styles.ptsLabel, { color: colors.mutedForeground }]}>pts</Text>
      </View>

      {/* Supprimer (pas pour le joueur par défaut) */}
      {score.joueur.id !== "default" && onDelete && (
        <TouchableOpacity
          style={[styles.deleteBtn, { backgroundColor: colors.red + "15" }]}
          onPress={onDelete}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialCommunityIcons name="trash-can-outline" size={14} color={colors.red} />
        </TouchableOpacity>
      )}
    </View>
  );
}

function AddJoueurModal({
  visible,
  onClose,
  onAdd,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (nom: string, avatar: string) => Promise<void>;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [nom, setNom] = useState("");
  const [avatar, setAvatar] = useState("👦");
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    if (!nom.trim()) return;
    setSaving(true);
    await onAdd(nom, avatar);
    setNom("");
    setAvatar("👦");
    setSaving(false);
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose} />
      <View
        style={[
          styles.modalSheet,
          { backgroundColor: colors.card, paddingBottom: insets.bottom + 20 },
        ]}
      >
        <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
        <Text style={[styles.modalTitle, { color: colors.foreground }]}>Nouveau joueur</Text>

        {/* Choix avatar */}
        <Text style={[styles.modalLabel, { color: colors.mutedForeground }]}>Avatar</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.avatarList}
        >
          {AVATARS.map((a) => (
            <TouchableOpacity
              key={a}
              style={[
                styles.avatarOption,
                { backgroundColor: avatar === a ? colors.navy : colors.muted },
              ]}
              onPress={() => setAvatar(a)}
            >
              <Text style={styles.avatarOptionEmoji}>{a}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Nom */}
        <Text style={[styles.modalLabel, { color: colors.mutedForeground }]}>Prénom</Text>
        <TextInput
          style={[
            styles.nomInput,
            { backgroundColor: colors.muted, color: colors.foreground, borderColor: nom ? colors.navy : colors.border },
          ]}
          value={nom}
          onChangeText={setNom}
          placeholder="Ex : Antoine"
          placeholderTextColor={colors.mutedForeground}
          maxLength={20}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleAdd}
        />

        <TouchableOpacity
          style={[
            styles.addBtn,
            { backgroundColor: nom.trim() ? colors.red : colors.muted },
          ]}
          onPress={handleAdd}
          disabled={!nom.trim() || saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Text style={styles.addBtnAvatar}>{avatar}</Text>
              <Text style={[styles.addBtnText, { color: nom.trim() ? "#FFF" : colors.mutedForeground }]}>
                Ajouter {nom.trim() || "le joueur"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

export default function ClassementPronosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topInset = Platform.OS === "web" ? 0 : insets.top;

  const [scores, setScores] = useState<JoueurScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const sb = await getScoreboard();
    setScores(sb);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddJoueur(nom: string, avatar: string) {
    await addJoueur(nom, avatar);
    await load();
  }

  async function handleDelete(joueurId: string, nom: string) {
    Alert.alert(
      `Supprimer ${nom} ?`,
      "Tous ses pronostics seront supprimés définitivement.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            await removeJoueur(joueurId);
            await load();
          },
        },
      ],
    );
  }

  const top3 = scores.slice(0, 3);
  const rest = scores.slice(3);
  const totalMatchsEvalues = scores[0]?.matchsEvalues ?? 0;
  const totalPronostics = scores.reduce((s, js) => s + js.pronostiquesCount, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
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
            <View style={[styles.heroBadge, { backgroundColor: colors.gold + "20" }]}>
              <MaterialCommunityIcons name="trophy" size={13} color={colors.gold} />
              <Text style={[styles.heroBadgeText, { color: colors.gold }]}>CLASSEMENT</Text>
            </View>
            <Text style={[styles.heroTitle, { color: "#FFF" }]}>Pronostiqueurs</Text>
            <Text style={[styles.heroSub, { color: "rgba(255,255,255,0.45)" }]}>
              {totalMatchsEvalues} match{totalMatchsEvalues !== 1 ? "s" : ""} évalué{totalMatchsEvalues !== 1 ? "s" : ""} · {totalPronostics} pronostic{totalPronostics !== 1 ? "s" : ""}
            </Text>
          </View>

          {/* Règles rapides */}
          <View style={styles.rulesRow}>
            {[
              { emoji: "🎯", label: "Score exact", pts: "3 pts" },
              { emoji: "✓", label: "Bon résultat", pts: "1 pt" },
              { emoji: "✗", label: "Mauvais", pts: "0 pt" },
            ].map((r) => (
              <View key={r.pts} style={[styles.ruleChip, { backgroundColor: "rgba(255,255,255,0.08)" }]}>
                <Text style={styles.ruleEmoji}>{r.emoji}</Text>
                <View>
                  <Text style={[styles.ruleLabel, { color: "rgba(255,255,255,0.55)" }]}>{r.label}</Text>
                  <Text style={[styles.rulePts, { color: colors.gold }]}>{r.pts}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.red} />
          </View>
        ) : (
          <>
            {/* ─── PODIUM ─── */}
            {top3.length > 0 && (
              <View style={styles.section}>
                <View style={styles.podiumRow}>
                  {top3[1] && <PodiumBlock score={top3[1]} rank={2} />}
                  {top3[0] && <PodiumBlock score={top3[0]} rank={1} />}
                  {top3[2] && <PodiumBlock score={top3[2]} rank={3} />}
                </View>
              </View>
            )}

            {/* ─── LISTE COMPLÈTE ─── */}
            <View style={styles.section}>
              <View style={[styles.listCard, { backgroundColor: colors.card }]}>
                {scores.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyEmoji}>🎯</Text>
                    <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                      Aucun pronostic évalué
                    </Text>
                    <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                      Le classement se met à jour automatiquement{"\n"}après chaque match joué.
                    </Text>
                  </View>
                ) : (
                  <>
                    {/* Header */}
                    <View style={[styles.listHead, { backgroundColor: colors.navy }]}>
                      <Text style={[styles.listHeadText, { color: "rgba(255,255,255,0.5)" }]}>#</Text>
                      <Text style={[styles.listHeadName, { color: "rgba(255,255,255,0.5)" }]}>Joueur</Text>
                      <Text style={[styles.listHeadPts, { color: colors.gold }]}>Pts</Text>
                    </View>

                    {scores.map((s, i) => (
                      <ScoreRow
                        key={s.joueur.id}
                        score={s}
                        rank={i + 1}
                        onDelete={
                          s.joueur.id !== "default"
                            ? () => handleDelete(s.joueur.id, s.joueur.nom)
                            : undefined
                        }
                      />
                    ))}
                  </>
                )}
              </View>
            </View>

            {/* ─── AJOUTER UN JOUEUR ─── */}
            <View style={[styles.section, { paddingBottom: 4 }]}>
              <TouchableOpacity
                style={[styles.addJoueurBtn, { backgroundColor: colors.navy }]}
                onPress={() => setShowModal(true)}
                activeOpacity={0.82}
              >
                <MaterialCommunityIcons name="account-plus" size={18} color={colors.gold} />
                <Text style={[styles.addJoueurText, { color: "#FFF" }]}>
                  Ajouter un joueur
                </Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color="rgba(255,255,255,0.4)" />
              </TouchableOpacity>
              <Text style={[styles.addJoueurHint, { color: colors.mutedForeground }]}>
                Chaque joueur saisit ses pronostics indépendamment depuis l'onglet Pronostics.
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      <AddJoueurModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        onAdd={handleAddJoueur}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { paddingTop: 80, alignItems: "center" },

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
  heroBody: { alignItems: "center", paddingTop: 4, gap: 6, paddingHorizontal: 16 },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  heroBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  heroTitle: { fontSize: 32, fontFamily: "Inter_700Bold" },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular" },

  rulesRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 16,
    flexWrap: "wrap",
  },
  ruleChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  ruleEmoji: { fontSize: 16 },
  ruleLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  rulePts: { fontSize: 13, fontFamily: "Inter_700Bold" },

  section: { paddingHorizontal: 16, marginTop: 20 },

  // Podium
  podiumRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  podiumBlock: { flex: 1, alignItems: "center" },
  podiumCenter: { flex: 1.2 },
  podiumTop: { alignItems: "center", gap: 4, marginBottom: 8 },
  crownEmoji: { fontSize: 20 },
  podiumAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  podiumAvatarEmoji: { fontSize: 28 },
  podiumName: { fontSize: 12, fontFamily: "Inter_700Bold", textAlign: "center", maxWidth: 80 },
  podiumPts: { fontSize: 15, fontFamily: "Inter_700Bold" },
  podiumBase: {
    width: "100%",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  podiumRank: { fontSize: 22, fontFamily: "Inter_700Bold" },

  // Liste
  listCard: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  listHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  listHeadText: { width: 32, fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  listHeadName: { flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold" },
  listHeadPts: { width: 42, fontSize: 11, fontFamily: "Inter_700Bold", textAlign: "center" },

  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 4,
  },
  rankCol: { width: 32, alignItems: "center" },
  rankBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  rankBubbleText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  rankPlain: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "center", width: 24 },
  playerCol: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  avatarEmoji: { fontSize: 28 },
  playerInfo: { flex: 1, gap: 4 },
  playerName: { fontSize: 14, fontFamily: "Inter_700Bold" },
  playerStats: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  statChip: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statChipText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  ptsCol: { width: 42, alignItems: "center" },
  ptsNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  ptsLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },

  // Empty
  emptyState: { alignItems: "center", paddingVertical: 40, gap: 10, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },

  // Add joueur
  addJoueurBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    marginBottom: 8,
  },
  addJoueurText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  addJoueurHint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18, paddingHorizontal: 4 },

  // Modal
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  modalHandle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  modalLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  avatarList: { gap: 10, paddingVertical: 4 },
  avatarOption: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarOptionEmoji: { fontSize: 24 },
  nomInput: {
    height: 50,
    borderRadius: 14,
    borderWidth: 2,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  addBtnAvatar: { fontSize: 18 },
  addBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
