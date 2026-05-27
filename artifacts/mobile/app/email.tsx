import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAnalysis } from "@/context/AnalysisContext";
import { generateFollowUpEmail } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

type Stage = "after_apply" | "after_phone" | "after_interview" | "negotiate";

const STAGES: { key: Stage; label: string; icon: keyof typeof Feather.glyphMap; desc: string; color: string }[] = [
  { key: "after_apply", label: "After Applying", icon: "send", desc: "Follow up if no response in 1-2 weeks", color: "#3B82F6" },
  { key: "after_phone", label: "After Phone Screen", icon: "phone", desc: "Thank you note after a screening call", color: "#A78BFA" },
  { key: "after_interview", label: "After Interview", icon: "user-check", desc: "Thank you note after any interview round", color: "#4ADE80" },
  { key: "negotiate", label: "Salary Negotiation", icon: "dollar-sign", desc: "Counter an offer professionally", color: "#E8FF47" },
];

export default function EmailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { analysis, jobDesc, resume } = useAnalysis();
  const [stage, setStage] = useState<Stage | null>(null);
  const [emails, setEmails] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleGenerate(s: Stage) {
    setStage(s);
    setEmails([]);
    setError("");
    setLoading(true);
    setSelectedIdx(0);
    try {
      const data = await generateFollowUpEmail(s, jobDesc, resume, analysis?.salaryMin, analysis?.salaryMax);
      setEmails(data.emails);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Generation failed. Please try again.");
      setStage(null);
    } finally {
      setLoading(false);
    }
  }

  async function copyEmail() {
    if (!emails[selectedIdx]) return;
    await Clipboard.setStringAsync(emails[selectedIdx]);
    setCopied(true);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopied(false), 2000);
  }

  async function shareEmail() {
    if (!emails[selectedIdx]) return;
    try { await Share.share({ message: emails[selectedIdx] }); } catch { }
  }

  const stageInfo = STAGES.find(s => s.key === stage);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Email Generator</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CHOOSE EMAIL TYPE</Text>

        {STAGES.map(s => (
          <TouchableOpacity
            key={s.key}
            style={[
              styles.stageCard,
              {
                backgroundColor: stage === s.key ? `${s.color}12` : colors.card,
                borderColor: stage === s.key ? `${s.color}50` : colors.border,
                borderRadius: colors.radius,
              },
            ]}
            onPress={() => handleGenerate(s.key)}
            activeOpacity={0.8}
            disabled={loading}
          >
            <View style={[styles.stageIcon, { backgroundColor: `${s.color}18` }]}>
              <Feather name={s.icon} size={18} color={s.color} />
            </View>
            <View style={styles.stageInfo}>
              <Text style={[styles.stageLabel, { color: stage === s.key ? s.color : colors.foreground }]}>{s.label}</Text>
              <Text style={[styles.stageDesc, { color: colors.mutedForeground }]}>{s.desc}</Text>
            </View>
            {loading && stage === s.key ? (
              <ActivityIndicator size="small" color={s.color} />
            ) : (
              <Feather name="arrow-right" size={16} color={stage === s.key ? s.color : colors.border} />
            )}
          </TouchableOpacity>
        ))}

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        {emails.length > 0 && !loading && stageInfo && (
          <>
            <View style={styles.resultHeader}>
              <Text style={[styles.resultTitle, { color: colors.foreground }]}>3 versions — pick your favorite</Text>
              <View style={styles.resultActions}>
                <TouchableOpacity onPress={shareEmail} hitSlop={8}>
                  <Feather name="share" size={16} color={colors.mutedForeground} />
                </TouchableOpacity>
                <TouchableOpacity onPress={copyEmail} hitSlop={8}>
                  <Feather name={copied ? "check" : "copy"} size={16} color={copied ? colors.success : colors.mutedForeground} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Version picker */}
            <View style={styles.versionPicker}>
              {emails.map((_, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.versionBtn,
                    {
                      backgroundColor: selectedIdx === i ? `${stageInfo.color}18` : colors.card,
                      borderColor: selectedIdx === i ? stageInfo.color : colors.border,
                      borderRadius: colors.radius - 2,
                    },
                  ]}
                  onPress={() => { setSelectedIdx(i); if (Platform.OS !== "web") Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.versionText, { color: selectedIdx === i ? stageInfo.color : colors.mutedForeground }]}>
                    Version {i + 1}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.emailCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <Text style={[styles.emailText, { color: colors.foreground }]}>{emails[selectedIdx]}</Text>
            </View>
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
  sectionLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  stageCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderWidth: 1, marginBottom: 10 },
  stageIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  stageInfo: { flex: 1 },
  stageLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  stageDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  errorBox: { padding: 12, borderRadius: 8, borderWidth: 1, marginTop: 8 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 24, marginBottom: 14 },
  resultTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  resultActions: { flexDirection: "row", gap: 16 },
  versionPicker: { flexDirection: "row", gap: 10, marginBottom: 14 },
  versionBtn: { flex: 1, paddingVertical: 10, alignItems: "center", borderWidth: 1 },
  versionText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  emailCard: { borderWidth: 1, padding: 18 },
  emailText: { fontSize: 14, lineHeight: 24, fontFamily: "Inter_400Regular" },
});
