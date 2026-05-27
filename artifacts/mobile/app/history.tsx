import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useHistory } from "@/context/HistoryContext";
import { useAnalysis } from "@/context/AnalysisContext";
import { HistoryItem } from "@/components/HistoryItem";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { entries, deleteEntry, clearAll } = useHistory();
  const withLetters = entries.filter(e => e.coverLetterVersions?.length > 0);
  const { setJobDesc, setResume, setAnalysis, setCoverLetter } = useAnalysis();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  function handleOpen(id: string) {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    setJobDesc(entry.jobDesc);
    setResume(entry.resume);
    setAnalysis(entry.analysis);
    setCoverLetter(entry.coverLetter);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/results");
  }

  function handleDelete(id: string) {
    deleteEntry(id);
  }

  function handleClearAll() {
    Alert.alert(
      "Clear history",
      "Delete all saved analyses? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete all",
          style: "destructive",
          onPress: () => {
            clearAll();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>History</Text>
        {entries.length > 0 ? (
          <TouchableOpacity onPress={handleClearAll} hitSlop={8}>
            <Text style={[styles.clearText, { color: colors.destructive }]}>Clear all</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 60 }} />
        )}
      </View>
      {withLetters.length > 0 && (
        <TouchableOpacity
          style={[styles.clBanner, { backgroundColor: `${"#4ADE80"}10`, borderBottomColor: `${"#4ADE80"}25` }]}
          onPress={() => router.push("/cover-letters")}
          activeOpacity={0.8}
        >
          <Feather name="mail" size={13} color="#4ADE80" />
          <Text style={[styles.clBannerText, { color: "#4ADE80" }]}>
            Cover Letter Library — {withLetters.length} {withLetters.length === 1 ? "job" : "jobs"} with saved drafts
          </Text>
          <Feather name="arrow-right" size={13} color="#4ADE80" />
        </TouchableOpacity>
      )}

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {entries.length === 0 ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="clock" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No history yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Your past analyses will appear here after you run your first match.
            </Text>
            <TouchableOpacity
              style={[styles.startBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={() => router.replace("/")}
              activeOpacity={0.8}
            >
              <Text style={[styles.startBtnText, { color: colors.primaryForeground }]}>Analyze a Job</Text>
              <Feather name="arrow-right" size={15} color={colors.primaryForeground} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={[styles.count, { color: colors.mutedForeground }]}>
              {entries.length} saved {entries.length === 1 ? "analysis" : "analyses"}
            </Text>
            {entries.map(entry => (
              <HistoryItem
                key={entry.id}
                entry={entry}
                onPress={() => handleOpen(entry.id)}
                onDelete={() => handleDelete(entry.id)}
              />
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { width: 32 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  clearText: { fontSize: 13, fontFamily: "Inter_500Medium", width: 60, textAlign: "right" },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  count: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 14, letterSpacing: 0.3 },
  empty: { flex: 1, alignItems: "center", paddingTop: 80, paddingHorizontal: 32, gap: 12 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular", textAlign: "center" },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
    marginTop: 12,
  },
  startBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  clBanner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  clBannerText: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium" },
});
