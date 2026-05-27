import { router } from "expo-router";
import React, { useRef } from "react";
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
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";

export default function InputScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { jobDesc, setJobDesc, resume, setResume } = useAnalysis();
  const [error, setError] = useState("");
  const resumeRef = useRef<TextInput>(null);

  function handleAnalyze() {
    if (!jobDesc.trim() || !resume.trim()) {
      setError("Please paste both the job description and your resume.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/analyzing");
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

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
          <View style={[styles.badge, { borderColor: colors.border }]}>
            <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>AI-POWERED</Text>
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
        </View>

        {/* Job Description */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>01 — JOB DESCRIPTION</Text>
          <TextInput
            style={[styles.textarea, { color: colors.foreground, borderColor: colors.border }]}
            placeholder="Paste the full job posting here..."
            placeholderTextColor={colors.mutedForeground}
            value={jobDesc}
            onChangeText={setJobDesc}
            multiline
            numberOfLines={6}
            returnKeyType="next"
            onSubmitEditing={() => resumeRef.current?.focus()}
            blurOnSubmit={false}
          />
        </View>

        {/* Resume */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>02 — YOUR RESUME</Text>
          <TextInput
            ref={resumeRef}
            style={[styles.textarea, { color: colors.foreground, borderColor: colors.border, minHeight: 160 }]}
            placeholder="Paste your resume text here..."
            placeholderTextColor={colors.mutedForeground}
            value={resume}
            onChangeText={setResume}
            multiline
            numberOfLines={8}
          />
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
          style={[styles.btn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          onPress={handleAnalyze}
          activeOpacity={0.8}
        >
          <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Analyze Match</Text>
          <Feather name="arrow-right" size={16} color={colors.primaryForeground} />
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
  logo: {
    fontSize: 13,
    letterSpacing: 3,
    fontFamily: "Inter_700Bold",
  },
  badge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    letterSpacing: 1,
    fontFamily: "Inter_500Medium",
  },
  hero: { marginBottom: 28 },
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tagText: {
    fontSize: 11,
    letterSpacing: 2.5,
    fontFamily: "Inter_700Bold",
  },
  heroTitle: {
    fontSize: 34,
    fontFamily: "Inter_700Bold",
    lineHeight: 42,
    marginBottom: 12,
  },
  heroSub: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
  },
  label: {
    fontSize: 10,
    letterSpacing: 2,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 12,
  },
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
  btnText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
});
