import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAnalysis } from "@/context/AnalysisContext";
import { useHistory, extractJobTitle } from "@/context/HistoryContext";
import { useTracker, extractCompany } from "@/context/TrackerContext";
import { ScoreRing } from "@/components/ScoreRing";
import { ScoreBar } from "@/components/ScoreBar";
import { KeywordTag } from "@/components/KeywordTag";
import { SectionCard } from "@/components/SectionCard";
import { generateCoverLetter } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

type Tab = "overview" | "keywords" | "cover";

const TOOLS: {
  label: string;
  sub: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  route: string;
}[] = [
  { label: "Rewrite Bullets", sub: "Tailored to this job", icon: "edit-3", color: "#E8FF47", route: "/rewrite" },
  { label: "Interview Prep", sub: "10 tailored Q&As", icon: "target", color: "#A78BFA", route: "/interview" },
  { label: "LinkedIn", sub: "Headline + About", icon: "linkedin", color: "#0A66C2", route: "/linkedin" },
  { label: "Email Templates", sub: "Follow-up & negotiate", icon: "mail", color: "#4ADE80", route: "/email" },
  { label: "Salary Benchmarks", sub: "Market rates + negotiation", icon: "dollar-sign", color: "#FB923C", route: "/salary" },
  { label: "Resume Score", sub: "Objective health check", icon: "file-text", color: "#E8FF47", route: "/resume-score" },
];

export default function ResultsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { analysis, jobDesc, resume, coverLetter, setCoverLetter, reset } = useAnalysis();
  const { saveEntry, addCoverLetterVersion } = useHistory();
  const { addJob } = useTracker();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loadingCover, setLoadingCover] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [tracked, setTracked] = useState(false);
  const savedRef = useRef(false);
  const entryIdRef = useRef<string | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    if (!analysis || savedRef.current) return;
    savedRef.current = true;
    saveEntry({ jobTitle: extractJobTitle(jobDesc), jobDesc, resume, analysis, coverLetter: "" })
      .then(id => { entryIdRef.current = id; });
  }, [analysis, jobDesc, resume, saveEntry]);

  if (!analysis) { router.replace("/"); return null; }

  function scoreColor(s: number) {
    if (s >= 75) return colors.success;
    if (s >= 50) return colors.primary;
    return colors.destructive;
  }

  function gradeColor(g: string) {
    if (g?.startsWith("A")) return colors.success;
    if (g?.startsWith("B")) return colors.primary;
    return colors.destructive;
  }

  async function copyText(text: string, key: string) {
    await Clipboard.setStringAsync(text);
    setCopiedKey(key);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  async function shareText(text: string) {
    try { await Share.share({ message: text }); } catch { }
  }

  async function handleGenerateCoverLetter() {
    setLoadingCover(true);
    try {
      const data = await generateCoverLetter(jobDesc, resume, analysis.topStrengths);
      setCoverLetter(data.coverLetter);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (entryIdRef.current) {
        addCoverLetterVersion(entryIdRef.current, data.coverLetter);
      }
    } catch {
      Alert.alert("Error", "Failed to generate cover letter. Please try again.");
    } finally {
      setLoadingCover(false);
    }
  }

  async function handleTrack() {
    await addJob({
      jobTitle: extractJobTitle(jobDesc),
      company: extractCompany(jobDesc),
      matchScore: analysis.matchScore,
      status: "bookmarked",
      notes: "",
      salaryMin: analysis.salaryMin,
      salaryMax: analysis.salaryMax,
    });
    setTracked(true);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const tabs: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
    { key: "overview", label: "Overview", icon: "bar-chart-2" },
    { key: "keywords", label: "Keywords", icon: "tag" },
    { key: "cover", label: "Cover Letter", icon: "mail" },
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
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => router.push("/history")} hitSlop={8}>
              <Feather name="clock" size={17} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push("/settings")} hitSlop={8}>
              <Feather name="settings" size={17} color={colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { reset(); savedRef.current = false; router.replace("/"); }} hitSlop={8}>
              <Feather name="plus" size={17} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Score Card */}
        <SectionCard style={styles.scoreCard}>
          <View style={styles.metaRow}>
            {analysis.matchGrade && (
              <View style={[styles.gradeBadge, { backgroundColor: `${gradeColor(analysis.matchGrade)}18`, borderColor: `${gradeColor(analysis.matchGrade)}40` }]}>
                <Text style={[styles.gradeText, { color: gradeColor(analysis.matchGrade) }]}>{analysis.matchGrade}</Text>
              </View>
            )}
            {analysis.seniority && (
              <View style={[styles.metaBadge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Text style={[styles.metaBadgeText, { color: colors.mutedForeground }]}>{analysis.seniority}</Text>
              </View>
            )}
            {(analysis.salaryMin || analysis.salaryMax) && (
              <View style={[styles.metaBadge, { backgroundColor: `${colors.success}10`, borderColor: `${colors.success}30` }]}>
                <Feather name="dollar-sign" size={10} color={colors.success} />
                <Text style={[styles.salaryText, { color: colors.success }]}>
                  {analysis.salaryMin ? `$${Math.round(analysis.salaryMin / 1000)}k` : ""}
                  {analysis.salaryMin && analysis.salaryMax ? " – " : ""}
                  {analysis.salaryMax ? `$${Math.round(analysis.salaryMax / 1000)}k` : ""}
                </Text>
              </View>
            )}
          </View>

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

        {/* Track CTA */}
        <TouchableOpacity
          style={[
            styles.trackBtn,
            {
              backgroundColor: tracked ? `${colors.success}12` : colors.card,
              borderColor: tracked ? `${colors.success}40` : colors.border,
              borderRadius: colors.radius,
            },
          ]}
          onPress={tracked ? () => router.push("/tracker") : handleTrack}
          activeOpacity={0.8}
        >
          <Feather name={tracked ? "check-circle" : "briefcase"} size={16} color={tracked ? colors.success : colors.mutedForeground} />
          <Text style={[styles.trackBtnText, { color: tracked ? colors.success : colors.foreground }]}>
            {tracked ? "Saved to Job Tracker — tap to view" : "Track this application"}
          </Text>
          <Feather name="chevron-right" size={14} color={tracked ? colors.success : colors.mutedForeground} />
        </TouchableOpacity>

        {/* Tools grid */}
        <Text style={[styles.toolsLabel, { color: colors.mutedForeground }]}>AI TOOLS FOR THIS JOB</Text>
        <View style={styles.toolsGrid}>
          {TOOLS.map(t => (
            <TouchableOpacity
              key={t.route}
              style={[styles.toolCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
              onPress={() => { if (Platform.OS !== "web") Haptics.selectionAsync(); router.push(t.route as any); }}
              activeOpacity={0.8}
            >
              <View style={[styles.toolIcon, { backgroundColor: `${t.color}18` }]}>
                <Feather name={t.icon} size={17} color={t.color} />
              </View>
              <Text style={[styles.toolLabel, { color: colors.foreground }]}>{t.label}</Text>
              <Text style={[styles.toolSub, { color: colors.mutedForeground }]}>{t.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tabs */}
        <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
          {tabs.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, activeTab === t.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
              onPress={() => { setActiveTab(t.key); if (Platform.OS !== "web") Haptics.selectionAsync(); }}
            >
              <Feather name={t.icon} size={13} color={activeTab === t.key ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.tabText, { color: activeTab === t.key ? colors.primary : colors.mutedForeground }, activeTab === t.key && { fontFamily: "Inter_600SemiBold" }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Overview */}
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
                {analysis.topStrengths.map((s, i) => <Text key={i} style={[styles.listItem, { color: colors.success }]}>· {s}</Text>)}
              </SectionCard>
              <SectionCard style={styles.halfCard}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>GAPS</Text>
                {analysis.criticalGaps.map((g, i) => <Text key={i} style={[styles.listItem, { color: colors.destructive }]}>· {g}</Text>)}
              </SectionCard>
            </View>

            {!!analysis.rewrittenSummary && (
              <SectionCard>
                <View style={styles.cardHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SUGGESTED SUMMARY</Text>
                  <View style={styles.iconRow}>
                    <TouchableOpacity onPress={() => shareText(analysis.rewrittenSummary)} hitSlop={8}>
                      <Feather name="share" size={14} color={colors.mutedForeground} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => copyText(analysis.rewrittenSummary, "summary")} hitSlop={8}>
                      <Feather name={copiedKey === "summary" ? "check" : "copy"} size={14} color={copiedKey === "summary" ? colors.success : colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[styles.summaryText, { color: colors.foreground }]}>{analysis.rewrittenSummary}</Text>
              </SectionCard>
            )}
          </>
        )}

        {/* Keywords */}
        {activeTab === "keywords" && (
          <>
            <SectionCard>
              <View style={styles.cardHeader}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>MISSING ({analysis.missingKeywords.length})</Text>
                <TouchableOpacity onPress={() => copyText(analysis.missingKeywords.join(", "), "missing")} hitSlop={8}>
                  <Feather name={copiedKey === "missing" ? "check" : "copy"} size={14} color={copiedKey === "missing" ? colors.success : colors.mutedForeground} />
                </TouchableOpacity>
              </View>
              <View style={styles.tagWrap}>{analysis.missingKeywords.map((k, i) => <KeywordTag key={i} label={k} variant="missing" />)}</View>
            </SectionCard>
            <SectionCard>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>PRESENT ({analysis.presentKeywords.length})</Text>
              <View style={styles.tagWrap}>{analysis.presentKeywords.map((k, i) => <KeywordTag key={i} label={k} variant="present" />)}</View>
            </SectionCard>
          </>
        )}

        {/* Cover Letter */}
        {activeTab === "cover" && (
          <>
            {!coverLetter && !loadingCover && (
              <SectionCard style={styles.coverEmpty}>
                <View style={[styles.coverIconWrap, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}30` }]}>
                  <Feather name="mail" size={28} color={colors.primary} />
                </View>
                <Text style={[styles.coverTitle, { color: colors.foreground }]}>Generate a tailored cover letter</Text>
                <Text style={[styles.coverSub, { color: colors.mutedForeground }]}>Personalized to this role using your actual experience</Text>
                <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary, borderRadius: colors.radius }]} onPress={handleGenerateCoverLetter} activeOpacity={0.8}>
                  <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Generate Cover Letter</Text>
                  <Feather name="arrow-right" size={15} color={colors.primaryForeground} />
                </TouchableOpacity>
              </SectionCard>
            )}
            {loadingCover && (
              <View style={styles.loadingCenter}>
                <ActivityIndicator color={colors.primary} size="large" />
                <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Writing your cover letter...</Text>
              </View>
            )}
            {!!coverLetter && !loadingCover && (
              <SectionCard>
                <View style={styles.cardHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>YOUR COVER LETTER</Text>
                  <View style={styles.iconRow}>
                    <TouchableOpacity onPress={() => shareText(coverLetter)} hitSlop={8}>
                      <Feather name="share" size={14} color={colors.mutedForeground} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => copyText(coverLetter, "cover")} hitSlop={8}>
                      <Feather name={copiedKey === "cover" ? "check" : "copy"} size={14} color={copiedKey === "cover" ? colors.success : colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[styles.coverText, { color: colors.foreground }]}>{coverLetter}</Text>
                <TouchableOpacity style={[styles.regenBtn, { borderColor: colors.border, borderRadius: colors.radius }]} onPress={handleGenerateCoverLetter}>
                  <Feather name="refresh-cw" size={12} color={colors.mutedForeground} />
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
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  logo: { fontSize: 13, letterSpacing: 3, fontFamily: "Inter_700Bold" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 18 },
  scoreCard: { marginBottom: 12 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  gradeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  gradeText: { fontSize: 13, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  metaBadge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  metaBadgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  salaryText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 20, marginBottom: 16 },
  scoreMeta: { flex: 1 },
  scoreLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  verdict: { fontSize: 13, lineHeight: 19, fontFamily: "Inter_400Regular" },
  divider: { height: 1, marginBottom: 16 },
  trackBtn: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderWidth: 1, marginBottom: 14 },
  trackBtnText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  toolsLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  toolsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  toolCard: { width: "47.5%", padding: 14, borderWidth: 1, gap: 6 },
  toolIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  toolLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  toolSub: { fontSize: 11, fontFamily: "Inter_400Regular" },
  tabBar: { flexDirection: "row", borderBottomWidth: 1, marginBottom: 14 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabText: { fontSize: 11, letterSpacing: 0.3, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 12 },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  bulletText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  twoCol: { flexDirection: "row", gap: 10 },
  halfCard: { flex: 1 },
  listItem: { fontSize: 12, lineHeight: 19, fontFamily: "Inter_400Regular", marginBottom: 4 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  iconRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  summaryText: { fontSize: 13, lineHeight: 22, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  tagWrap: { flexDirection: "row", flexWrap: "wrap" },
  coverEmpty: { alignItems: "center", gap: 12, paddingVertical: 40 },
  coverIconWrap: { width: 72, height: 72, borderRadius: 36, borderWidth: 1, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  coverTitle: { fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  coverSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 4 },
  btn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 28, marginTop: 4 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  loadingCenter: { alignItems: "center", paddingVertical: 60, gap: 16 },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  coverText: { fontSize: 14, lineHeight: 26, fontFamily: "Inter_400Regular" },
  regenBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 16, paddingVertical: 10, borderWidth: 1 },
  regenText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
