import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { scoreResume } from "@/lib/api";
import { ScoreRing } from "@/components/ScoreRing";
import { ScoreBar } from "@/components/ScoreBar";
import { SectionCard } from "@/components/SectionCard";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface ResumeScoreResult {
  overallScore: number;
  grade: string;
  verdict: string;
  atsScore: number;
  impactScore: number;
  clarityScore: number;
  lengthScore: number;
  sections: { name: string; score: number; feedback: string }[];
  topFixes: { priority: "critical" | "high" | "medium"; fix: string; why: string }[];
  strengths: string[];
  wordCount: number;
  actionVerbsFound: string[];
  weakPhrasesFound: string[];
}

export default function ResumeScoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [resume, setResume] = useState("");
  const [result, setResult] = useState<ResumeScoreResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;
  const ready = resume.trim().length > 50;

  async function handleScore() {
    if (!ready) { setError("Paste your resume to get started."); return; }
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const data = await scoreResume(resume);
      setResult(data);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Scoring failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function scoreColor(s: number) {
    if (s >= 75) return colors.success;
    if (s >= 50) return colors.primary;
    return colors.destructive;
  }

  function gradeColor(g: string) {
    if (!g) return colors.mutedForeground;
    if (g.startsWith("A")) return colors.success;
    if (g.startsWith("B")) return colors.primary;
    return colors.destructive;
  }

  const priorityColor = {
    critical: colors.destructive,
    high: "#FB923C",
    medium: colors.primary,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Resume Score</Text>
        {result && (
          <TouchableOpacity onPress={() => { setResult(null); setResume(""); }} hitSlop={8}>
            <Feather name="refresh-cw" size={17} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
        {!result && <View style={{ width: 20 }} />}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        {!result && !loading && (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Intro */}
            <View style={[styles.infoCard, { backgroundColor: `${colors.primary}10`, borderColor: `${colors.primary}30`, borderRadius: colors.radius }]}>
              <View style={styles.infoRow}>
                {[
                  { icon: "bar-chart-2" as const, label: "Health Score" },
                  { icon: "check-circle" as const, label: "ATS Check" },
                  { icon: "edit-3" as const, label: "5 Quick Fixes" },
                ].map((item, i) => (
                  <View key={i} style={styles.infoItem}>
                    <Feather name={item.icon} size={18} color={colors.primary} />
                    <Text style={[styles.infoItemLabel, { color: colors.foreground }]}>{item.label}</Text>
                  </View>
                ))}
              </View>
              <Text style={[styles.infoDesc, { color: colors.mutedForeground }]}>
                No job posting needed. Get an objective score on your resume's clarity, impact, ATS-friendliness, and structure — plus the exact changes to make.
              </Text>
            </View>

            <View style={styles.inputLabel}>
              <Text style={[styles.label, { color: colors.mutedForeground }]}>YOUR RESUME</Text>
              {resume.trim().length > 0 && (
                <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{resume.trim().split(/\s+/).length} words</Text>
              )}
            </View>

            <TextInput
              style={[styles.textarea, { color: colors.foreground, backgroundColor: colors.card, borderColor: resume.trim() ? `${colors.primary}40` : colors.border }]}
              placeholder="Paste your resume here..."
              placeholderTextColor={colors.mutedForeground}
              value={resume}
              onChangeText={v => { setResume(v); setError(""); }}
              multiline
              textAlignVertical="top"
            />

            {!!error && (
              <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
                <Feather name="alert-circle" size={13} color={colors.destructive} />
                <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: ready ? colors.primary : colors.card, borderRadius: colors.radius, borderWidth: ready ? 0 : 1, borderColor: colors.border }]}
              onPress={handleScore}
              activeOpacity={0.85}
            >
              <Text style={[styles.btnText, { color: ready ? colors.primaryForeground : colors.mutedForeground }]}>
                Score My Resume
              </Text>
              <Feather name="arrow-right" size={16} color={ready ? colors.primaryForeground : colors.mutedForeground} />
            </TouchableOpacity>
          </ScrollView>
        )}

        {loading && (
          <View style={styles.loadingScreen}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[styles.loadingTitle, { color: colors.foreground }]}>Analyzing your resume...</Text>
            <Text style={[styles.loadingSub, { color: colors.mutedForeground }]}>Checking structure, impact, ATS signals, and clarity</Text>
          </View>
        )}

        {result && !loading && (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero score */}
            <SectionCard style={styles.heroCard}>
              <View style={styles.heroTop}>
                <ScoreRing score={result.overallScore} color={scoreColor(result.overallScore)} size={84} />
                <View style={styles.heroMeta}>
                  {result.grade && (
                    <View style={[styles.gradeBadge, { backgroundColor: `${gradeColor(result.grade)}15`, borderColor: `${gradeColor(result.grade)}40` }]}>
                      <Text style={[styles.gradeText, { color: gradeColor(result.grade) }]}>{result.grade}</Text>
                    </View>
                  )}
                  <Text style={[styles.heroLabel, { color: colors.mutedForeground }]}>RESUME HEALTH</Text>
                  <Text style={[styles.verdict, { color: colors.foreground }]}>{result.verdict}</Text>
                  {result.wordCount > 0 && (
                    <Text style={[styles.wordCount, { color: colors.mutedForeground }]}>{result.wordCount} words</Text>
                  )}
                </View>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <ScoreBar label="ATS Readability" value={result.atsScore} color={scoreColor(result.atsScore)} />
              <ScoreBar label="Impact & Quantification" value={result.impactScore} color={scoreColor(result.impactScore)} />
              <ScoreBar label="Clarity & Formatting" value={result.clarityScore} color={scoreColor(result.clarityScore)} />
              <ScoreBar label="Length & Density" value={result.lengthScore} color={scoreColor(result.lengthScore)} />
            </SectionCard>

            {/* Top Fixes */}
            <SectionCard>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>TOP FIXES — IN ORDER OF IMPACT</Text>
              {result.topFixes.map((f, i) => (
                <View key={i} style={[styles.fixRow, { borderBottomColor: colors.border }]}>
                  <View style={[styles.fixBadge, { backgroundColor: `${priorityColor[f.priority]}15` }]}>
                    <Text style={[styles.fixPriority, { color: priorityColor[f.priority] }]}>
                      {f.priority.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.fixContent}>
                    <Text style={[styles.fixText, { color: colors.foreground }]}>{f.fix}</Text>
                    <Text style={[styles.fixWhy, { color: colors.mutedForeground }]}>{f.why}</Text>
                  </View>
                </View>
              ))}
            </SectionCard>

            {/* Section Breakdown */}
            {result.sections.length > 0 && (
              <SectionCard>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>SECTION BREAKDOWN</Text>
                {result.sections.map((s, i) => (
                  <View key={i} style={styles.sectionRow}>
                    <View style={styles.sectionHeader}>
                      <Text style={[styles.sectionName, { color: colors.foreground }]}>{s.name}</Text>
                      <Text style={[styles.sectionScore, { color: scoreColor(s.score) }]}>{s.score}/100</Text>
                    </View>
                    <View style={[styles.progressBg, { backgroundColor: colors.muted }]}>
                      <View style={[styles.progressFill, { width: `${s.score}%`, backgroundColor: scoreColor(s.score) }]} />
                    </View>
                    <Text style={[styles.sectionFeedback, { color: colors.mutedForeground }]}>{s.feedback}</Text>
                  </View>
                ))}
              </SectionCard>
            )}

            {/* What's working */}
            {result.strengths.length > 0 && (
              <SectionCard>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>WHAT'S WORKING</Text>
                {result.strengths.map((s, i) => (
                  <View key={i} style={styles.strengthRow}>
                    <Feather name="check" size={13} color={colors.success} />
                    <Text style={[styles.strengthText, { color: colors.foreground }]}>{s}</Text>
                  </View>
                ))}
              </SectionCard>
            )}

            {/* Language signals */}
            <View style={styles.twoCol}>
              {result.actionVerbsFound.length > 0 && (
                <SectionCard style={styles.halfCard}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>STRONG VERBS</Text>
                  {result.actionVerbsFound.slice(0, 6).map((v, i) => (
                    <Text key={i} style={[styles.verbText, { color: colors.success }]}>· {v}</Text>
                  ))}
                </SectionCard>
              )}
              {result.weakPhrasesFound.length > 0 && (
                <SectionCard style={styles.halfCard}>
                  <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>WEAK PHRASES</Text>
                  {result.weakPhrasesFound.slice(0, 6).map((v, i) => (
                    <Text key={i} style={[styles.verbText, { color: colors.destructive }]}>· {v}</Text>
                  ))}
                </SectionCard>
              )}
            </View>

            {/* Analyze with a job */}
            <TouchableOpacity
              style={[styles.analyzeJobBtn, { backgroundColor: `${colors.primary}12`, borderColor: `${colors.primary}30`, borderRadius: colors.radius }]}
              onPress={() => router.replace("/")}
              activeOpacity={0.85}
            >
              <Feather name="briefcase" size={16} color={colors.primary} />
              <View style={styles.analyzeJobContent}>
                <Text style={[styles.analyzeJobTitle, { color: colors.primary }]}>Analyze against a specific job</Text>
                <Text style={[styles.analyzeJobSub, { color: colors.mutedForeground }]}>Paste a job description to see your match score, missing keywords, and get a tailored cover letter</Text>
              </View>
              <Feather name="arrow-right" size={14} color={colors.primary} />
            </TouchableOpacity>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  infoCard: { borderWidth: 1, padding: 16, marginBottom: 20 },
  infoRow: { flexDirection: "row", justifyContent: "space-around", marginBottom: 14 },
  infoItem: { alignItems: "center", gap: 6 },
  infoItemLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  infoDesc: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", textAlign: "center" },
  inputLabel: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  label: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  charCount: { fontSize: 11, fontFamily: "Inter_400Regular" },
  textarea: { borderWidth: 1, borderRadius: 10, padding: 16, fontSize: 13, lineHeight: 21, fontFamily: "Inter_400Regular", minHeight: 280, textAlignVertical: "top", marginBottom: 14 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 12 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  loadingScreen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 },
  loadingTitle: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  loadingSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  heroCard: { marginBottom: 12 },
  heroTop: { flexDirection: "row", gap: 20, alignItems: "center", marginBottom: 20 },
  heroMeta: { flex: 1, gap: 6 },
  gradeBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  gradeText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  heroLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  verdict: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular" },
  wordCount: { fontSize: 11, fontFamily: "Inter_400Regular" },
  divider: { height: 1, marginBottom: 16 },
  sectionTitle: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  fixRow: { flexDirection: "row", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  fixBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, alignSelf: "flex-start", flexShrink: 0 },
  fixPriority: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  fixContent: { flex: 1, gap: 4 },
  fixText: { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 19 },
  fixWhy: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  sectionRow: { marginBottom: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  sectionName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  sectionScore: { fontSize: 13, fontFamily: "Inter_700Bold" },
  progressBg: { height: 5, borderRadius: 3, overflow: "hidden", marginBottom: 6 },
  progressFill: { height: 5, borderRadius: 3 },
  sectionFeedback: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular" },
  strengthRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  strengthText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  twoCol: { flexDirection: "row", gap: 10 },
  halfCard: { flex: 1 },
  verbText: { fontSize: 12, lineHeight: 20, fontFamily: "Inter_400Regular" },
  analyzeJobBtn: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderWidth: 1, marginTop: 4 },
  analyzeJobContent: { flex: 1, gap: 3 },
  analyzeJobTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  analyzeJobSub: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular" },
});
