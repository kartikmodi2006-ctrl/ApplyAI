import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Clipboard,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAnalysis } from "@/context/AnalysisContext";
import { ScoreRing } from "@/components/ScoreRing";
import { ScoreBar } from "@/components/ScoreBar";
import { KeywordTag } from "@/components/KeywordTag";
import { SectionCard } from "@/components/SectionCard";
import { generateCoverLetter } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

type Tab = "overview" | "keywords" | "cover";

export default function ResultsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { analysis, jobDesc, resume, coverLetter, setCoverLetter, reset } = useAnalysis();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loadingCover, setLoadingCover] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!analysis) {
    router.replace("/");
    return null;
  }

  function scoreColor(s: number) {
    if (s >= 75) return colors.success;
    if (s >= 50) return colors.primary;
    return colors.destructive;
  }

  function copyText(text: string, key: string) {
    Clipboard.setString(text);
    setCopiedKey(key);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  async function handleGenerateCoverLetter() {
    setLoadingCover(true);
    try {
      const data = await generateCoverLetter(jobDesc, resume, analysis.topStrengths);
      setCoverLetter(data.coverLetter);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to generate cover letter. Please try again.");
    } finally {
      setLoadingCover(false);
    }
  }

  function handleReset() {
    reset();
    router.replace("/");
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "keywords", label: "Keywords" },
    { key: "cover", label: "Cover Letter" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 12, paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.logo, { color: colors.primary }]}>▲ APPLYAI</Text>
          <TouchableOpacity onPress={handleReset} style={styles.resetBtn}>
            <Feather name="refresh-ccw" size={16} color={colors.mutedForeground} />
            <Text style={[styles.resetText, { color: colors.mutedForeground }]}>New</Text>
          </TouchableOpacity>
        </View>

        {/* Score Card */}
        <SectionCard style={styles.scoreCard}>
          <View style={styles.scoreRow}>
            <ScoreRing score={analysis.matchScore} color={scoreColor(analysis.matchScore)} />
            <View style={styles.scoreMeta}>
              <Text style={[styles.scoreLabel, { color: colors.mutedForeground }]}>OVERALL MATCH</Text>
              <Text style={[styles.verdict, { color: colors.foreground }]}>{analysis.verdict}</Text>
            </View>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <ScoreBar label="ATS Compatibility" value={analysis.atsScore} color={scoreColor(analysis.atsScore)} />
          <ScoreBar label="Resume Strength" value={analysis.strengthScore} color={scoreColor(analysis.strengthScore)} />
        </SectionCard>

        {/* Tabs */}
        <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
          {tabs.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, activeTab === t.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
              onPress={() => {
                setActiveTab(t.key);
                Haptics.selectionAsync();
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === t.key ? colors.primary : colors.mutedForeground },
                  activeTab === t.key && { fontFamily: "Inter_600SemiBold" },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <>
            <SectionCard>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>QUICK WINS</Text>
              {analysis.quickWins.map((w, i) => (
                <View key={i} style={styles.bulletRow}>
                  <Feather name="arrow-right" size={13} color={colors.primary} />
                  <Text style={[styles.bulletText, { color: colors.foreground }]}>{w}</Text>
                </View>
              ))}
            </SectionCard>

            <View style={styles.twoCol}>
              <SectionCard style={styles.halfCard}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>STRENGTHS</Text>
                {analysis.topStrengths.map((s, i) => (
                  <Text key={i} style={[styles.strengthText, { color: colors.success }]}>· {s}</Text>
                ))}
              </SectionCard>
              <SectionCard style={styles.halfCard}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>GAPS</Text>
                {analysis.criticalGaps.map((g, i) => (
                  <Text key={i} style={[styles.strengthText, { color: colors.destructive }]}>· {g}</Text>
                ))}
              </SectionCard>
            </View>

            {!!analysis.rewrittenSummary && (
              <SectionCard>
                <View style={styles.cardHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SUGGESTED SUMMARY</Text>
                  <TouchableOpacity onPress={() => copyText(analysis.rewrittenSummary, "summary")}>
                    <Feather
                      name={copiedKey === "summary" ? "check" : "copy"}
                      size={15}
                      color={copiedKey === "summary" ? colors.success : colors.mutedForeground}
                    />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.summaryText, { color: colors.foreground }]}>
                  {analysis.rewrittenSummary}
                </Text>
              </SectionCard>
            )}
          </>
        )}

        {/* Keywords Tab */}
        {activeTab === "keywords" && (
          <>
            <SectionCard>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>MISSING — ADD THESE</Text>
              <View style={styles.tagWrap}>
                {analysis.missingKeywords.map((k, i) => (
                  <KeywordTag key={i} label={k} variant="missing" />
                ))}
              </View>
            </SectionCard>
            <SectionCard>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>PRESENT — GOOD MATCHES</Text>
              <View style={styles.tagWrap}>
                {analysis.presentKeywords.map((k, i) => (
                  <KeywordTag key={i} label={k} variant="present" />
                ))}
              </View>
            </SectionCard>
          </>
        )}

        {/* Cover Letter Tab */}
        {activeTab === "cover" && (
          <>
            {!coverLetter && !loadingCover && (
              <SectionCard style={styles.coverEmpty}>
                <Feather name="mail" size={32} color={colors.primary} />
                <Text style={[styles.coverTitle, { color: colors.foreground }]}>
                  Generate a tailored cover letter
                </Text>
                <Text style={[styles.coverSub, { color: colors.mutedForeground }]}>
                  Personalized to this role using your actual experience
                </Text>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
                  onPress={handleGenerateCoverLetter}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Generate</Text>
                  <Feather name="arrow-right" size={15} color={colors.primaryForeground} />
                </TouchableOpacity>
              </SectionCard>
            )}

            {loadingCover && (
              <View style={styles.loadingCenter}>
                <ActivityIndicator color={colors.primary} size="large" />
                <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
                  Writing your cover letter...
                </Text>
              </View>
            )}

            {!!coverLetter && !loadingCover && (
              <SectionCard>
                <View style={styles.cardHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>YOUR COVER LETTER</Text>
                  <TouchableOpacity onPress={() => copyText(coverLetter, "cover")}>
                    <Feather
                      name={copiedKey === "cover" ? "check" : "copy"}
                      size={15}
                      color={copiedKey === "cover" ? colors.success : colors.mutedForeground}
                    />
                  </TouchableOpacity>
                </View>
                <Text style={[styles.coverText, { color: colors.foreground }]}>{coverLetter}</Text>
                <TouchableOpacity
                  style={[styles.regenBtn, { borderColor: colors.border, borderRadius: colors.radius }]}
                  onPress={handleGenerateCoverLetter}
                >
                  <Feather name="refresh-cw" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.regenText, { color: colors.mutedForeground }]}>Regenerate</Text>
                </TouchableOpacity>
              </SectionCard>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  logo: { fontSize: 13, letterSpacing: 3, fontFamily: "Inter_700Bold" },
  resetBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  resetText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  scoreCard: { marginBottom: 16 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 20, marginBottom: 16 },
  scoreMeta: { flex: 1 },
  scoreLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  verdict: { fontSize: 14, lineHeight: 20, fontFamily: "Inter_400Regular" },
  divider: { height: 1, marginBottom: 16 },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: { fontSize: 12, letterSpacing: 0.5, fontFamily: "Inter_500Medium" },
  sectionTitle: {
    fontSize: 10,
    letterSpacing: 2,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 12,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 10,
  },
  bulletText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  twoCol: { flexDirection: "row", gap: 10 },
  halfCard: { flex: 1 },
  strengthText: { fontSize: 12, lineHeight: 20, fontFamily: "Inter_400Regular", marginBottom: 4 },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 13,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
  tagWrap: { flexDirection: "row", flexWrap: "wrap" },
  coverEmpty: { alignItems: "center", gap: 12, paddingVertical: 36 },
  coverTitle: { fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "center" },
  coverSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 4 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
    marginTop: 4,
  },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  loadingCenter: { alignItems: "center", paddingVertical: 60, gap: 16 },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  coverText: { fontSize: 14, lineHeight: 24, fontFamily: "Inter_400Regular" },
  regenBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
    paddingVertical: 10,
    borderWidth: 1,
  },
  regenText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
