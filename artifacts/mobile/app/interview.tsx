import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAnalysis } from "@/context/AnalysisContext";
import { getInterviewPrep } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface Question {
  category: string;
  question: string;
  suggestedAnswer: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Behavioral: "#A78BFA",
  Technical: "#38BDF8",
  Cultural: "#4ADE80",
  Situational: "#FB923C",
  Other: "#555555",
};

export default function InterviewScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { jobDesc, resume, analysis } = useAnalysis();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [practiced, setPracticed] = useState<Record<number, boolean>>({});

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const categories = [...new Set(questions.map(q => q.category))];

  async function handleGenerate() {
    setError("");
    setLoading(true);
    setQuestions([]);
    setExpanded({});
    try {
      const data = await getInterviewPrep(jobDesc, resume, analysis?.topStrengths ?? [], analysis?.criticalGaps ?? []);
      setQuestions(data.questions);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Failed to generate. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function toggleExpand(i: number) {
    setExpanded(prev => ({ ...prev, [i]: !prev[i] }));
    if (Platform.OS !== "web") Haptics.selectionAsync();
  }

  function togglePracticed(i: number) {
    setPracticed(prev => ({ ...prev, [i]: !prev[i] }));
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  const practicedCount = Object.values(practiced).filter(Boolean).length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Interview Prep</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <Feather name="target" size={15} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            Questions are tailored to this specific job and your background — not generic. Each includes a suggested answer framework based on your experience.
          </Text>
        </View>

        {questions.length === 0 && !loading && (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            onPress={handleGenerate}
            activeOpacity={0.8}
          >
            <Feather name="target" size={16} color={colors.primaryForeground} />
            <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Generate Interview Questions</Text>
          </TouchableOpacity>
        )}

        {loading && (
          <View style={styles.loadingCenter}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
              Crafting personalized questions...
            </Text>
          </View>
        )}

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        {questions.length > 0 && !loading && (
          <>
            {/* Progress */}
            <View style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <View style={styles.progressRow}>
                <Text style={[styles.progressText, { color: colors.foreground }]}>
                  {practicedCount} / {questions.length} practiced
                </Text>
                <Text style={[styles.progressPct, { color: colors.primary }]}>
                  {Math.round((practicedCount / questions.length) * 100)}%
                </Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View
                  style={[styles.progressFill, { backgroundColor: colors.primary, width: `${(practicedCount / questions.length) * 100}%` }]}
                />
              </View>
            </View>

            {/* Category legend */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.legend} contentContainerStyle={styles.legendContent}>
              {categories.map(cat => (
                <View key={cat} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: CATEGORY_COLORS[cat] ?? "#555" }]} />
                  <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{cat}</Text>
                </View>
              ))}
            </ScrollView>

            {questions.map((q, i) => {
              const catColor = CATEGORY_COLORS[q.category] ?? "#555";
              const isExpanded = expanded[i];
              const isPracticed = practiced[i];

              return (
                <View
                  key={i}
                  style={[
                    styles.questionCard,
                    {
                      backgroundColor: colors.card,
                      borderColor: isPracticed ? `${colors.success}40` : colors.border,
                      borderRadius: colors.radius,
                    },
                  ]}
                >
                  <TouchableOpacity onPress={() => toggleExpand(i)} activeOpacity={0.8}>
                    <View style={styles.questionHeader}>
                      <View style={[styles.catBadge, { backgroundColor: `${catColor}18`, borderColor: `${catColor}35` }]}>
                        <Text style={[styles.catText, { color: catColor }]}>{q.category}</Text>
                      </View>
                      <View style={styles.questionRight}>
                        <TouchableOpacity
                          onPress={() => togglePracticed(i)}
                          hitSlop={8}
                          style={[styles.checkBtn, { borderColor: isPracticed ? colors.success : colors.border, backgroundColor: isPracticed ? `${colors.success}18` : "transparent" }]}
                        >
                          <Feather name="check" size={12} color={isPracticed ? colors.success : colors.mutedForeground} />
                        </TouchableOpacity>
                        <Feather name={isExpanded ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
                      </View>
                    </View>
                    <Text style={[styles.questionText, { color: colors.foreground }]}>{q.question}</Text>
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.answerSection}>
                      <View style={[styles.separator, { backgroundColor: colors.border }]} />
                      <Text style={[styles.answerLabel, { color: colors.primary }]}>SUGGESTED ANSWER FRAMEWORK</Text>
                      <Text style={[styles.answerText, { color: colors.mutedForeground }]}>{q.suggestedAnswer}</Text>
                    </View>
                  )}
                </View>
              );
            })}

            <TouchableOpacity
              style={[styles.regenBtn, { borderColor: colors.border, borderRadius: colors.radius }]}
              onPress={handleGenerate}
            >
              <Feather name="refresh-cw" size={13} color={colors.mutedForeground} />
              <Text style={[styles.regenText, { color: colors.mutedForeground }]}>Regenerate questions</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  infoCard: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderWidth: 1, marginBottom: 20 },
  infoText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15, marginBottom: 24 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  loadingCenter: { alignItems: "center", paddingVertical: 60, gap: 16 },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  errorBox: { padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 12 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  progressCard: { padding: 16, borderWidth: 1, marginBottom: 16 },
  progressRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  progressText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  progressPct: { fontSize: 13, fontFamily: "Inter_700Bold" },
  progressTrack: { height: 4, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  legend: { maxHeight: 36, marginBottom: 16 },
  legendContent: { flexDirection: "row", gap: 16, alignItems: "center" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  questionCard: { borderWidth: 1, padding: 14, marginBottom: 10 },
  questionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  catBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12, borderWidth: 1 },
  catText: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  questionRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  checkBtn: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  questionText: { fontSize: 14, lineHeight: 21, fontFamily: "Inter_500Medium" },
  answerSection: {},
  separator: { height: 1, marginVertical: 12 },
  answerLabel: { fontSize: 9, letterSpacing: 1.5, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  answerText: { fontSize: 13, lineHeight: 21, fontFamily: "Inter_400Regular" },
  regenBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderWidth: 1, marginTop: 8 },
  regenText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
