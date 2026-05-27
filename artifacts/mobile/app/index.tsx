import { router } from "expo-router";
import React, { useRef, useState } from "react";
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
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";

export default function InputScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { jobDesc, setJobDesc, resume, setResume } = useAnalysis();
  const { entries } = useHistory();
  const [error, setError] = useState("");
  const resumeRef = useRef<TextInput>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  function handleAnalyze() {
    if (!jobDesc.trim() || !resume.trim()) {
      setError("Please paste both the job description and your resume.");
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setError("");
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/analyzing");
  }

  function handleHistory() {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    router.push("/history");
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
          <TouchableOpacity onPress={handleHistory} style={[styles.historyBtn, { borderColor: colors.border }]}>
            <Feather name="clock" size={13} color={colors.mutedForeground} />
            <Text style={[styles.historyText, { color: colors.mutedForeground }]}>
              {entries.length > 0 ? `${entries.length}` : "History"}
            </Text>
          </TouchableOpacity>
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
            numberOfLines={6}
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
            numberOfLines={8}
          />
          {!resume.trim() && (
            <View style={styles.tipRow}>
              <Feather name="info" size={11} color={colors.mutedForeground} />
              <Text style={[styles.tip, { color: colors.mutedForeground }]}>Plain text works best — skip PDF formatting</Text>
            </View>
          )}
        </View>

        {/* Error */}
        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
            <Feather name="alert-circle" size={14} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        {/* CTA */}
        <TouchableOpacity
          style={[
            styles.btn,
            {
              backgroundColor: jobDesc.trim() && resume.trim() ? colors.primary : colors.card,
              borderRadius: colors.radius,
              borderWidth: jobDesc.trim() && resume.trim() ? 0 : 1,
              borderColor: colors.border,
            },
          ]}
          onPress={handleAnalyze}
          activeOpacity={0.8}
        >
          <Text style={[styles.btnText, { color: jobDesc.trim() && resume.trim() ? colors.primaryForeground : colors.mutedForeground }]}>
            Analyze Match
          </Text>
          <Feather
            name="arrow-right"
            size={16}
            color={jobDesc.trim() && resume.trim() ? colors.primaryForeground : colors.mutedForeground}
          />
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  logo: { fontSize: 13, letterSpacing: 3, fontFamily: "Inter_700Bold" },
  historyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  historyText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  hero: { marginBottom: 28 },
  tag: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tagText: { fontSize: 11, letterSpacing: 2.5, fontFamily: "Inter_700Bold" },
  heroTitle: { fontSize: 34, fontFamily: "Inter_700Bold", lineHeight: 42, marginBottom: 12 },
  heroSub: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular" },
  card: { borderWidth: 1, borderRadius: 12, padding: 20, marginBottom: 12 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  label: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  charCount: { fontSize: 10, fontFamily: "Inter_400Regular" },
  textarea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: "Inter_400Regular",
    minHeight: 120,
    textAlignVertical: "top",
  },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 8 },
  tip: { fontSize: 11, fontFamily: "Inter_400Regular" },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    marginTop: 4,
  },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
});
