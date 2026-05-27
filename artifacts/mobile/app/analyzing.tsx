import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAnalysis } from "@/context/AnalysisContext";
import { LoadingDots } from "@/components/LoadingDots";
import { analyzeMatch } from "@/lib/api";
import * as Haptics from "expo-haptics";

const STEPS = [
  "Scanning job requirements",
  "Evaluating ATS compatibility",
  "Matching your keywords",
  "Scoring overall fit",
  "Building your report",
];

export default function AnalyzingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { jobDesc, resume, setAnalysis } = useAnalysis();
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState("");
  const ran = useRef(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const interval = setInterval(() => {
      setStepIndex(i => Math.min(i + 1, STEPS.length - 1));
    }, 900);

    analyzeMatch(jobDesc, resume)
      .then((data) => {
        clearInterval(interval);
        setAnalysis(data);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace("/results");
      })
      .catch((e) => {
        clearInterval(interval);
        setError(e.message ?? "Something went wrong. Please try again.");
      });

    return () => clearInterval(interval);
  }, [jobDesc, resume, setAnalysis]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad }]}>
      <View style={styles.inner}>
        <Text style={[styles.logo, { color: colors.primary }]}>▲ APPLYAI</Text>

        <View style={styles.center}>
          <LoadingDots />

          <Text style={[styles.title, { color: colors.foreground }]}>Analyzing your match</Text>

          <View style={styles.stepsContainer}>
            {STEPS.map((step, i) => (
              <View key={step} style={styles.stepRow}>
                <View
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor:
                        i < stepIndex
                          ? colors.success
                          : i === stepIndex
                          ? colors.primary
                          : colors.border,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.stepText,
                    {
                      color:
                        i < stepIndex
                          ? colors.success
                          : i === stepIndex
                          ? colors.foreground
                          : colors.mutedForeground,
                      fontFamily: i === stepIndex ? "Inter_600SemiBold" : "Inter_400Regular",
                    },
                  ]}
                >
                  {step}
                </Text>
                {i < stepIndex && (
                  <Text style={[styles.check, { color: colors.success }]}>✓</Text>
                )}
              </View>
            ))}
          </View>

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              <Text
                style={[styles.retry, { color: colors.primary }]}
                onPress={() => router.back()}
              >
                ← Go back and try again
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 20 },
  logo: { fontSize: 13, letterSpacing: 3, fontFamily: "Inter_700Bold" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginTop: 24,
    marginBottom: 40,
    textAlign: "center",
  },
  stepsContainer: { width: "100%", maxWidth: 280 },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  stepDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  stepText: { fontSize: 14, flex: 1 },
  check: { fontSize: 14, fontFamily: "Inter_700Bold" },
  errorBox: { marginTop: 32, alignItems: "center", gap: 12 },
  errorText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  retry: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
