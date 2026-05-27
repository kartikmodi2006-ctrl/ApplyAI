import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { HistoryEntry } from "@/context/HistoryContext";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface HistoryItemProps {
  entry: HistoryEntry;
  onPress: () => void;
  onDelete: () => void;
}

function scoreColor(s: number, colors: ReturnType<typeof useColors>) {
  if (s >= 75) return colors.success;
  if (s >= 50) return colors.primary;
  return colors.destructive;
}

function formatDate(ts: number) {
  const d = new Date(ts);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function HistoryItem({ entry, onPress, onDelete }: HistoryItemProps) {
  const colors = useColors();
  const sc = scoreColor(entry.analysis.matchScore, colors);

  function handleDelete() {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onDelete();
  }

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.scoreBadge, { backgroundColor: `${sc}18`, borderColor: `${sc}40` }]}>
        <Text style={[styles.score, { color: sc }]}>{entry.analysis.matchScore}</Text>
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
          {entry.jobTitle}
        </Text>
        <Text style={[styles.verdict, { color: colors.mutedForeground }]} numberOfLines={2}>
          {entry.analysis.verdict}
        </Text>
        <View style={styles.meta}>
          <Text style={[styles.date, { color: colors.mutedForeground }]}>{formatDate(entry.createdAt)}</Text>
          {entry.coverLetter ? (
            <View style={styles.coverPill}>
              <Feather name="mail" size={10} color={colors.primary} />
              <Text style={[styles.coverPillText, { color: colors.primary }]}>Cover letter</Text>
            </View>
          ) : null}
        </View>
      </View>

      <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} hitSlop={12}>
        <Feather name="trash-2" size={15} color={colors.mutedForeground} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderWidth: 1,
    marginBottom: 10,
    gap: 14,
  },
  scoreBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  score: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  content: { flex: 1, gap: 3 },
  title: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  verdict: { fontSize: 12, lineHeight: 17, fontFamily: "Inter_400Regular" },
  meta: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  date: { fontSize: 11, fontFamily: "Inter_400Regular" },
  coverPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: "rgba(232,255,71,0.08)",
  },
  coverPillText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  deleteBtn: { padding: 4, flexShrink: 0 },
});
