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
import { optimizeLinkedIn } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface LinkedInResult {
  headline: string;
  about: string;
  skills: string[];
  tagline: string;
}

function CopyBlock({
  label,
  value,
  onCopy,
  onShare,
  copied,
  accent,
}: {
  label: string;
  value: string;
  onCopy: () => void;
  onShare: () => void;
  copied: boolean;
  accent?: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.block, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
      <View style={styles.blockHeader}>
        <Text style={[styles.blockLabel, { color: accent ?? colors.primary }]}>{label}</Text>
        <View style={styles.blockActions}>
          <TouchableOpacity onPress={onShare} hitSlop={8}>
            <Feather name="share" size={14} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onCopy} hitSlop={8}>
            <Feather name={copied ? "check" : "copy"} size={14} color={copied ? colors.success : colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={[styles.blockText, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

export default function LinkedInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { analysis, jobDesc, resume } = useAnalysis();
  const [result, setResult] = useState<LinkedInResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleGenerate() {
    setError("");
    setLoading(true);
    try {
      const data = await optimizeLinkedIn(jobDesc, resume, analysis?.topStrengths ?? [], analysis?.missingKeywords ?? []);
      setResult(data);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Generation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text: string, key: string) {
    await Clipboard.setStringAsync(text);
    setCopied(key);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopied(""), 2000);
  }

  async function shareText(text: string) {
    try { await Share.share({ message: text }); } catch { }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>LinkedIn Optimizer</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: "#0A66C2" + "40", borderRadius: colors.radius }]}>
          <View style={[styles.infoIcon, { backgroundColor: "#0A66C215" }]}>
            <Feather name="linkedin" size={16} color="#0A66C2" />
          </View>
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            Generates a LinkedIn headline, About section, and top skills — all tailored to the role you're targeting. Copy each section directly into your profile.
          </Text>
        </View>

        {!result && !loading && (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: "#0A66C2", borderRadius: colors.radius }]}
            onPress={handleGenerate}
            activeOpacity={0.85}
          >
            <Feather name="linkedin" size={16} color="#fff" />
            <Text style={[styles.btnText, { color: "#fff" }]}>Optimize LinkedIn Profile</Text>
          </TouchableOpacity>
        )}

        {loading && (
          <View style={styles.loadingCenter}>
            <ActivityIndicator color="#0A66C2" size="large" />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>Optimizing your profile...</Text>
          </View>
        )}

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        {result && !loading && (
          <>
            {result.tagline && (
              <View style={[styles.taglineCard, { backgroundColor: "#0A66C215", borderColor: "#0A66C230", borderRadius: colors.radius }]}>
                <Text style={[styles.taglineText, { color: "#0A66C2" }]}>{result.tagline}</Text>
              </View>
            )}

            <CopyBlock
              label="HEADLINE"
              value={result.headline}
              onCopy={() => copyText(result.headline, "headline")}
              onShare={() => shareText(result.headline)}
              copied={copied === "headline"}
              accent="#0A66C2"
            />
            <CopyBlock
              label="ABOUT SECTION"
              value={result.about}
              onCopy={() => copyText(result.about, "about")}
              onShare={() => shareText(result.about)}
              copied={copied === "about"}
              accent="#0A66C2"
            />

            <View style={[styles.block, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <View style={styles.blockHeader}>
                <Text style={[styles.blockLabel, { color: "#0A66C2" }]}>TOP SKILLS TO ADD</Text>
                <TouchableOpacity onPress={() => copyText(result.skills.join(", "), "skills")} hitSlop={8}>
                  <Feather name={copied === "skills" ? "check" : "copy"} size={14} color={copied === "skills" ? colors.success : colors.mutedForeground} />
                </TouchableOpacity>
              </View>
              <View style={styles.skillsWrap}>
                {result.skills.map((s, i) => (
                  <View key={i} style={[styles.skillTag, { backgroundColor: "#0A66C215", borderColor: "#0A66C230" }]}>
                    <Text style={styles.skillTagText}>{s}</Text>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.regenBtn, { borderColor: colors.border, borderRadius: colors.radius }]}
              onPress={handleGenerate}
            >
              <Feather name="refresh-cw" size={13} color={colors.mutedForeground} />
              <Text style={[styles.regenText, { color: colors.mutedForeground }]}>Regenerate</Text>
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
  infoCard: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14, borderWidth: 1.5, marginBottom: 20 },
  infoIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  infoText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15, marginBottom: 24 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  loadingCenter: { alignItems: "center", paddingVertical: 60, gap: 16 },
  loadingText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  errorBox: { padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 12 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  taglineCard: { padding: 14, borderWidth: 1, marginBottom: 14, alignItems: "center" },
  taglineText: { fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "center", fontStyle: "italic" },
  block: { borderWidth: 1, padding: 16, marginBottom: 12 },
  blockHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  blockLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  blockActions: { flexDirection: "row", gap: 14 },
  blockText: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular" },
  skillsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  skillTag: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 6, borderWidth: 1 },
  skillTagText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#0A66C2" },
  regenBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderWidth: 1, marginTop: 4 },
  regenText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
