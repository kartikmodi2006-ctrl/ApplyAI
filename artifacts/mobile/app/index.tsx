import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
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
import { useAnalysis } from "@/context/AnalysisContext";
import { useHistory } from "@/context/HistoryContext";
import { useTracker } from "@/context/TrackerContext";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

export default function InputScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { jobDesc, setJobDesc, resume, setResume } = useAnalysis();
  const { entries } = useHistory();
  const { jobs } = useTracker();
  const [error, setError] = useState("");
  const resumeRef = useRef<TextInput>(null);
  const checkedOnboarding = useRef(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;
  const ready = jobDesc.trim().length > 0 && resume.trim().length > 0;

  useEffect(() => {
    if (checkedOnboarding.current) return;
    checkedOnboarding.current = true;
    AsyncStorage.getItem("@applyai_onboarded").then(v => {
      if (v !== "1") router.replace("/onboarding");
    });
  }, []);

  function handleAnalyze() {
    if (!ready) {
      setError("Please paste both the job description and your resume.");
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setError("");
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/analyzing");
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 12, paddingBottom: botPad + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.logo, { color: colors.primary }]}>▲ APPLYAI</Text>
          <View style={styles.headerActions}>
            {jobs.length > 0 && (
              <TouchableOpacity
                onPress={() => { if (Platform.OS !== "web") Haptics.selectionAsync(); router.push("/tracker"); }}
                style={[styles.headerBtn, { borderColor: colors.border }]}
              >
                <Feather name="briefcase" size={12} color={colors.mutedForeground} />
                <Text style={[styles.headerBtnText, { color: colors.mutedForeground }]}>{jobs.length}</Text>
              </TouchableOpacity>
            )}
            {entries.length > 0 && (
              <TouchableOpacity
                onPress={() => { if (Platform.OS !== "web") Haptics.selectionAsync(); router.push("/history"); }}
                style={[styles.headerBtn, { borderColor: colors.border }]}
              >
                <Feather name="clock" size={12} color={colors.mutedForeground} />
                <Text style={[styles.headerBtnText, { color: colors.mutedForeground }]}>{entries.length}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => { if (Platform.OS !== "web") Haptics.selectionAsync(); router.push("/settings"); }}
              style={[styles.settingsBtn, { borderColor: colors.border }]}
            >
              <Feather name="settings" size={15} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.tag}>
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.tagText, { color: colors.primary }]}>JOB MATCH ANALYZER</Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.foreground }]}>
            Stop guessing.{"\n"}Start matching.
          </Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>
            Paste a job description and your resume. Get your ATS score, missing keywords, quick wins, and a tailored cover letter — in seconds.
          </Text>
          <View style={styles.featurePills}>
            {["ATS Score", "Bullet Rewriter", "Interview Prep", "Cover Letter", "LinkedIn", "Job Tracker"].map(f => (
              <View key={f} style={[styles.pill, { borderColor: colors.border, backgroundColor: colors.card }]}>
                <Text style={[styles.pillText, { color: colors.mutedForeground }]}>{f}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Job Description */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>01 — JOB DESCRIPTION</Text>
            {jobDesc.trim().length > 0 && (
              <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{jobDesc.trim().length} chars</Text>
            )}
          </View>
          <TextInput
            style={[styles.textarea, { color: colors.foreground, borderColor: jobDesc.trim() ? colors.primary + "40" : colors.border }]}
            placeholder="Paste the full job posting here..."
            placeholderTextColor={colors.mutedForeground}
            value={jobDesc}
            onChangeText={v => { setJobDesc(v); setError(""); }}
            multiline
            returnKeyType="next"
            onSubmitEditing={() => resumeRef.current?.focus()}
            blurOnSubmit={false}
          />
          {!jobDesc.trim() && (
            <View style={styles.tipRow}>
              <Feather name="info" size={11} color={colors.mutedForeground} />
              <Text style={[styles.tip, { color: colors.mutedForeground }]}>Paste the full posting for best results</Text>
            </View>
          )}
        </View>

        {/* Resume */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>02 — YOUR RESUME</Text>
            {resume.trim().length > 0 && (
              <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{resume.trim().length} chars</Text>
            )}
          </View>
          <TextInput
            ref={resumeRef}
            style={[styles.textarea, { color: colors.foreground, borderColor: resume.trim() ? colors.primary + "40" : colors.border, minHeight: 160 }]}
            placeholder="Paste your resume text here..."
            placeholderTextColor={colors.mutedForeground}
            value={resume}
            onChangeText={v => { setResume(v); setError(""); }}
            multiline
          />
          {!resume.trim() && (
            <View style={styles.tipRow}>
              <Feather name="info" size={11} color={colors.mutedForeground} />
              <Text style={[styles.tip, { color: colors.mutedForeground }]}>Plain text works best — skip PDF formatting</Text>
            </View>
          )}
        </View>

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
            <Feather name="alert-circle" size={14} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: ready ? colors.primary : colors.card, borderRadius: colors.radius, borderWidth: ready ? 0 : 1, borderColor: colors.border }]}
          onPress={handleAnalyze}
          activeOpacity={0.8}
        >
          <Text style={[styles.btnText, { color: ready ? colors.primaryForeground : colors.mutedForeground }]}>
            Analyze Match
          </Text>
          <Feather name="arrow-right" size={16} color={ready ? colors.primaryForeground : colors.mutedForeground} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.resumeScoreBtn, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
          onPress={() => { if (Platform.OS !== "web") Haptics.selectionAsync(); router.push("/resume-score"); }}
          activeOpacity={0.8}
        >
          <View style={[styles.resumeScoreIcon, { backgroundColor: `${colors.primary}15` }]}>
            <Feather name="file-text" size={15} color={colors.primary} />
          </View>
          <View style={styles.resumeScoreContent}>
            <Text style={[styles.resumeScoreTitle, { color: colors.foreground }]}>Score my resume</Text>
            <Text style={[styles.resumeScoreSub, { color: colors.mutedForeground }]}>No job posting needed — get an objective health score</Text>
          </View>
          <Feather name="chevron-right" size={15} color={colors.mutedForeground} />
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  logo: { fontSize: 13, letterSpacing: 3, fontFamily: "Inter_700Bold" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerBtn: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 5 },
  headerBtnText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  settingsBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  hero: { marginBottom: 24 },
  tag: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tagText: { fontSize: 11, letterSpacing: 2.5, fontFamily: "Inter_700Bold" },
  heroTitle: { fontSize: 32, fontFamily: "Inter_700Bold", lineHeight: 40, marginBottom: 12 },
  heroSub: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular", marginBottom: 16 },
  featurePills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  pillText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  card: { borderWidth: 1, borderRadius: 12, padding: 20, marginBottom: 12 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  label: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  charCount: { fontSize: 10, fontFamily: "Inter_400Regular" },
  textarea: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", minHeight: 120, textAlignVertical: "top" },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 8 },
  tip: { fontSize: 11, fontFamily: "Inter_400Regular" },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 12 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, marginTop: 4 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  resumeScoreBtn: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderWidth: 1, marginTop: 10 },
  resumeScoreIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  resumeScoreContent: { flex: 1 },
  resumeScoreTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  resumeScoreSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});
