import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAnalysis } from "@/context/AnalysisContext";
import { rewriteBullets } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface BulletResult {
  original: string;
  rewrites: string[];
}

export default function RewriteScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { resume, jobDesc, analysis } = useAnalysis();
  const [bullets, setBullets] = useState(
    resume
      .split("\n")
      .map(l => l.trim())
      .filter(l => l.startsWith("•") || l.startsWith("-") || l.startsWith("·") || /^\d+\./.test(l))
      .slice(0, 12)
      .join("\n") || ""
  );
  const [results, setResults] = useState<BulletResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [selectedRewrites, setSelectedRewrites] = useState<Record<number, number>>({});

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleRewrite() {
    if (!bullets.trim()) { setError("Add some resume bullets above."); return; }
    setError("");
    setLoading(true);
    setResults([]);
    try {
      const data = await rewriteBullets(bullets, jobDesc, analysis?.missingKeywords ?? []);
      setResults(data.results);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Rewrite failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text: string, key: string) {
    await Clipboard.setStringAsync(text);
    setCopiedKey(key);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  async function copyAllSelected() {
    const lines = results.map((r, i) => {
      const idx = selectedRewrites[i] ?? 0;
      return r.rewrites[idx];
    });
    await Clipboard.setStringAsync(lines.join("\n"));
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedKey("all");
    setTimeout(() => setCopiedKey(""), 2000);
  }

  async function shareAll() {
    const lines = results.map((r, i) => {
      const idx = selectedRewrites[i] ?? 0;
      return r.rewrites[idx];
    });
    await Share.share({ message: lines.join("\n") });
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Bullet Rewriter</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <Feather name="zap" size={15} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
            AI rewrites your bullets to match the job's keywords and tone. Pick your favorite version from 3 options per bullet.
          </Text>
        </View>

        {/* Bullets input */}
        <Text style={[styles.label, { color: colors.mutedForeground }]}>YOUR RESUME BULLETS</Text>
        <TextInput
          style={[styles.textarea, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]}
          value={bullets}
          onChangeText={setBullets}
          multiline
          placeholder={"• Led cross-functional team of 8 engineers\n• Improved system performance by 30%\n• Managed $2M annual budget"}
          placeholderTextColor={colors.mutedForeground}
        />
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          Paste bullets from your resume — one per line. Missing keywords for this job will be woven in.
        </Text>

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
          onPress={handleRewrite}
          activeOpacity={0.8}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.primaryForeground} size="small" />
          ) : (
            <Feather name="zap" size={16} color={colors.primaryForeground} />
          )}
          <Text style={[styles.btnText, { color: colors.primaryForeground }]}>
            {loading ? "Rewriting..." : "Rewrite Bullets"}
          </Text>
        </TouchableOpacity>

        {results.length > 0 && !loading && (
          <>
            <View style={styles.resultsHeader}>
              <Text style={[styles.resultsTitle, { color: colors.foreground }]}>
                {results.length} bullets rewritten
              </Text>
              <View style={styles.copyAllRow}>
                <TouchableOpacity onPress={copyAllSelected} style={styles.iconTextBtn}>
                  <Feather name={copiedKey === "all" ? "check" : "copy"} size={14} color={copiedKey === "all" ? colors.success : colors.primary} />
                  <Text style={[styles.iconBtnText, { color: copiedKey === "all" ? colors.success : colors.primary }]}>Copy all</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={shareAll} style={styles.iconTextBtn}>
                  <Feather name="share" size={14} color={colors.primary} />
                  <Text style={[styles.iconBtnText, { color: colors.primary }]}>Share</Text>
                </TouchableOpacity>
              </View>
            </View>

            {results.map((r, i) => (
              <View key={i} style={[styles.bulletCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
                <Text style={[styles.originalLabel, { color: colors.mutedForeground }]}>ORIGINAL</Text>
                <Text style={[styles.originalText, { color: colors.mutedForeground }]}>{r.original}</Text>

                <View style={[styles.separator, { backgroundColor: colors.border }]} />

                <Text style={[styles.rewriteLabel, { color: colors.primary }]}>3 REWRITES — TAP TO SELECT</Text>
                {r.rewrites.map((rw, j) => {
                  const isSelected = (selectedRewrites[i] ?? 0) === j;
                  return (
                    <TouchableOpacity
                      key={j}
                      style={[
                        styles.rewriteOption,
                        {
                          borderColor: isSelected ? colors.primary : colors.border,
                          backgroundColor: isSelected ? `${colors.primary}0F` : "transparent",
                          borderRadius: colors.radius - 2,
                        },
                      ]}
                      onPress={() => {
                        setSelectedRewrites(prev => ({ ...prev, [i]: j }));
                        if (Platform.OS !== "web") Haptics.selectionAsync();
                      }}
                    >
                      <View style={styles.rewriteRow}>
                        <View style={[styles.selectDot, { borderColor: isSelected ? colors.primary : colors.border, backgroundColor: isSelected ? colors.primary : "transparent" }]} />
                        <Text style={[styles.rewriteText, { color: isSelected ? colors.foreground : colors.mutedForeground }]}>{rw}</Text>
                      </View>
                      {isSelected && (
                        <TouchableOpacity
                          style={styles.copyIcon}
                          onPress={() => copyText(rw, `${i}-${j}`)}
                          hitSlop={8}
                        >
                          <Feather
                            name={copiedKey === `${i}-${j}` ? "check" : "copy"}
                            size={13}
                            color={copiedKey === `${i}-${j}` ? colors.success : colors.primary}
                          />
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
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
  label: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  textarea: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 13, lineHeight: 22, fontFamily: "Inter_400Regular", minHeight: 140, textAlignVertical: "top", marginBottom: 8 },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18, marginBottom: 20 },
  errorBox: { padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 12 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15, marginBottom: 24 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  resultsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  resultsTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  copyAllRow: { flexDirection: "row", gap: 16 },
  iconTextBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  iconBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  bulletCard: { borderWidth: 1, padding: 16, marginBottom: 14 },
  originalLabel: { fontSize: 9, letterSpacing: 1.5, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  originalText: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular", marginBottom: 12, fontStyle: "italic" },
  separator: { height: 1, marginBottom: 12 },
  rewriteLabel: { fontSize: 9, letterSpacing: 1.5, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  rewriteOption: { borderWidth: 1, padding: 12, marginBottom: 8 },
  rewriteRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  selectDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, marginTop: 2, flexShrink: 0 },
  rewriteText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  copyIcon: { alignSelf: "flex-end", marginTop: 8 },
});
