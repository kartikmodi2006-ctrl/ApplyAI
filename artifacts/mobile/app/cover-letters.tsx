import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useHistory, HistoryEntry, CoverLetterVersion } from "@/context/HistoryContext";
import { useAnalysis } from "@/context/AnalysisContext";
import { generateCoverLetter } from "@/lib/api";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function VersionCard({
  version,
  isLatest,
  entryId,
  onDelete,
  onRename,
}: {
  version: CoverLetterVersion;
  isLatest: boolean;
  entryId: string;
  onDelete: () => void;
  onRename: (label: string) => void;
}) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(version.label);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await Clipboard.setStringAsync(version.text);
    setCopied(true);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShare() {
    try { await Share.share({ message: version.text }); } catch { }
  }

  function handleSaveLabel() {
    setEditing(false);
    if (label.trim()) onRename(label.trim());
  }

  const preview = version.text.split("\n").filter(Boolean).slice(0, 2).join(" ").slice(0, 140);

  return (
    <View style={[styles.vCard, { backgroundColor: colors.card, borderColor: isLatest ? `${colors.primary}40` : colors.border, borderRadius: colors.radius }]}>
      {/* Version header */}
      <View style={styles.vCardHeader}>
        <View style={styles.vCardTitleRow}>
          {editing ? (
            <TextInput
              style={[styles.labelInput, { color: colors.foreground, borderColor: colors.primary, backgroundColor: colors.background }]}
              value={label}
              onChangeText={setLabel}
              onBlur={handleSaveLabel}
              onSubmitEditing={handleSaveLabel}
              autoFocus
              returnKeyType="done"
            />
          ) : (
            <TouchableOpacity onPress={() => setEditing(true)} hitSlop={6}>
              <Text style={[styles.vLabel, { color: isLatest ? colors.primary : colors.foreground }]}>{version.label}</Text>
            </TouchableOpacity>
          )}
          {isLatest && (
            <View style={[styles.latestBadge, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}30` }]}>
              <Text style={[styles.latestText, { color: colors.primary }]}>Latest</Text>
            </View>
          )}
        </View>
        <Text style={[styles.vTime, { color: colors.mutedForeground }]}>{timeAgo(version.createdAt)}</Text>
      </View>

      {/* Preview / full text */}
      <TouchableOpacity onPress={() => { setExpanded(e => !e); if (Platform.OS !== "web") Haptics.selectionAsync(); }} activeOpacity={0.9}>
        <Text style={[styles.vPreview, { color: expanded ? colors.foreground : colors.mutedForeground }]} numberOfLines={expanded ? undefined : 3}>
          {expanded ? version.text : preview + (version.text.length > 140 ? "…" : "")}
        </Text>
        <Text style={[styles.vExpand, { color: colors.primary }]}>{expanded ? "Show less ↑" : "Read full ↓"}</Text>
      </TouchableOpacity>

      {/* Actions */}
      <View style={[styles.vActions, { borderTopColor: colors.border }]}>
        <TouchableOpacity style={styles.vAction} onPress={handleCopy}>
          <Feather name={copied ? "check" : "copy"} size={14} color={copied ? colors.success : colors.mutedForeground} />
          <Text style={[styles.vActionText, { color: copied ? colors.success : colors.mutedForeground }]}>{copied ? "Copied" : "Copy"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.vAction} onPress={handleShare}>
          <Feather name="share" size={14} color={colors.mutedForeground} />
          <Text style={[styles.vActionText, { color: colors.mutedForeground }]}>Share</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.vAction} onPress={() => setEditing(true)}>
          <Feather name="edit-2" size={14} color={colors.mutedForeground} />
          <Text style={[styles.vActionText, { color: colors.mutedForeground }]}>Rename</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.vAction} onPress={onDelete}>
          <Feather name="trash-2" size={14} color={colors.destructive} />
          <Text style={[styles.vActionText, { color: colors.destructive }]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function CoverLettersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { entries, addCoverLetterVersion, updateVersionLabel, deleteCoverLetterVersion } = useHistory();
  const { setJobDesc, setResume, setAnalysis, setCoverLetter } = useAnalysis();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const withLetters = entries.filter(e => e.coverLetterVersions?.length > 0);
  const selected = selectedId ? entries.find(e => e.id === selectedId) ?? null : null;
  const totalVersions = withLetters.reduce((acc, e) => acc + (e.coverLetterVersions?.length ?? 0), 0);

  async function handleGenerateNew(entry: HistoryEntry) {
    setGenerating(true);
    try {
      const data = await generateCoverLetter(entry.jobDesc, entry.resume, entry.analysis.topStrengths);
      await addCoverLetterVersion(entry.id, data.coverLetter);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Failed to generate a new version. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  function handleOpenInResults(entry: HistoryEntry) {
    setJobDesc(entry.jobDesc);
    setResume(entry.resume);
    setAnalysis(entry.analysis);
    setCoverLetter(entry.coverLetter);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/results");
  }

  function handleDeleteVersion(entry: HistoryEntry, versionId: string) {
    const version = entry.coverLetterVersions.find(v => v.id === versionId);
    Alert.alert(
      "Delete Version",
      `Delete "${version?.label ?? "this version"}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteCoverLetterVersion(entry.id, versionId);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            // if no versions left, go back to library
            if ((entry.coverLetterVersions?.length ?? 0) <= 1) setSelectedId(null);
          },
        },
      ]
    );
  }

  // ── Detail view ────────────────────────────────────────────────
  if (selected) {
    const versions = [...(selected.coverLetterVersions ?? [])].reverse();
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => setSelectedId(null)} hitSlop={8}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>{selected.jobTitle}</Text>
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>{versions.length} version{versions.length !== 1 ? "s" : ""}</Text>
          </View>
          <TouchableOpacity
            style={[styles.newVerBtn, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}30` }]}
            onPress={() => handleGenerateNew(selected)}
            disabled={generating}
          >
            {generating
              ? <ActivityIndicator size="small" color={colors.primary} />
              : <Feather name="plus" size={15} color={colors.primary} />}
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Open in results */}
          <TouchableOpacity
            style={[styles.openResultsBtn, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={() => handleOpenInResults(selected)}
            activeOpacity={0.8}
          >
            <Feather name="bar-chart-2" size={14} color={colors.mutedForeground} />
            <Text style={[styles.openResultsText, { color: colors.mutedForeground }]}>
              Open analysis · {selected.analysis.matchScore}% match
            </Text>
            <Feather name="arrow-right" size={13} color={colors.mutedForeground} />
          </TouchableOpacity>

          {versions.map((v, i) => (
            <VersionCard
              key={v.id}
              version={v}
              isLatest={i === 0}
              entryId={selected.id}
              onDelete={() => handleDeleteVersion(selected, v.id)}
              onRename={label => updateVersionLabel(selected.id, v.id, label)}
            />
          ))}

          <TouchableOpacity
            style={[styles.generateMoreBtn, { borderColor: colors.border, borderRadius: colors.radius }]}
            onPress={() => handleGenerateNew(selected)}
            disabled={generating}
            activeOpacity={0.8}
          >
            {generating ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Feather name="refresh-cw" size={14} color={colors.primary} />
            )}
            <Text style={[styles.generateMoreText, { color: colors.primary }]}>
              {generating ? "Generating…" : "Generate new version"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // ── Library view ────────────────────────────────────────────────
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Cover Letter Library</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {withLetters.length === 0 ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="mail" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No cover letters yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Analyze a job and generate a cover letter from the results screen — it'll appear here automatically.
            </Text>
            <TouchableOpacity
              style={[styles.emptyBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={() => router.replace("/")}
              activeOpacity={0.8}
            >
              <Text style={[styles.emptyBtnText, { color: colors.primaryForeground }]}>Analyze a Job</Text>
              <Feather name="arrow-right" size={15} color={colors.primaryForeground} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={[styles.libCount, { color: colors.mutedForeground }]}>
              {withLetters.length} {withLetters.length === 1 ? "job" : "jobs"} · {totalVersions} total {totalVersions === 1 ? "version" : "versions"}
            </Text>
            {withLetters.map(entry => {
              const latestVersion = entry.coverLetterVersions[entry.coverLetterVersions.length - 1];
              const vCount = entry.coverLetterVersions.length;
              return (
                <TouchableOpacity
                  key={entry.id}
                  style={[styles.entryCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
                  onPress={() => { setSelectedId(entry.id); if (Platform.OS !== "web") Haptics.selectionAsync(); }}
                  activeOpacity={0.8}
                >
                  <View style={styles.entryTop}>
                    <View style={styles.entryTitleRow}>
                      <Text style={[styles.entryTitle, { color: colors.foreground }]} numberOfLines={1}>{entry.jobTitle}</Text>
                      <View style={[styles.versionBadge, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}30` }]}>
                        <Text style={[styles.versionBadgeText, { color: colors.primary }]}>{vCount} {vCount === 1 ? "version" : "versions"}</Text>
                      </View>
                    </View>
                    <Text style={[styles.entryMeta, { color: colors.mutedForeground }]}>
                      Last updated {timeAgo(latestVersion.createdAt)} · {entry.analysis.matchScore}% match
                    </Text>
                  </View>
                  <Text style={[styles.entryPreview, { color: colors.mutedForeground }]} numberOfLines={2}>
                    {latestVersion.text.replace(/\n+/g, " ").slice(0, 120)}…
                  </Text>
                  <View style={[styles.entryFooter, { borderTopColor: colors.border }]}>
                    {entry.coverLetterVersions.slice(-3).reverse().map((v, i) => (
                      <View key={v.id} style={[styles.versionPip, { backgroundColor: i === 0 ? `${colors.primary}30` : colors.muted, borderColor: i === 0 ? `${colors.primary}50` : colors.border }]}>
                        <Text style={[styles.versionPipText, { color: i === 0 ? colors.primary : colors.mutedForeground }]}>{v.label}</Text>
                      </View>
                    ))}
                    {vCount > 3 && <Text style={[styles.moreVersions, { color: colors.mutedForeground }]}>+{vCount - 3} more</Text>}
                    <Feather name="chevron-right" size={14} color={colors.mutedForeground} style={{ marginLeft: "auto" }} />
                  </View>
                </TouchableOpacity>
              );
            })}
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
  headerCenter: { flex: 1, alignItems: "center", paddingHorizontal: 12 },
  headerTitle: { fontSize: 15, fontFamily: "Inter_700Bold", textAlign: "center" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  newVerBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  libCount: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 14, letterSpacing: 0.3 },
  entryCard: { borderWidth: 1, marginBottom: 12, overflow: "hidden" },
  entryTop: { padding: 16, paddingBottom: 10 },
  entryTitleRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  entryTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  versionBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  versionBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  entryMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  entryPreview: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular", paddingHorizontal: 16, paddingBottom: 12 },
  entryFooter: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1 },
  versionPip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  versionPipText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  moreVersions: { fontSize: 11, fontFamily: "Inter_400Regular" },
  // detail
  openResultsBtn: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderWidth: 1, marginBottom: 16 },
  openResultsText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  vCard: { borderWidth: 1, marginBottom: 12, overflow: "hidden" },
  vCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", padding: 14, paddingBottom: 8 },
  vCardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  vLabel: { fontSize: 14, fontFamily: "Inter_700Bold" },
  latestBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  latestText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  vTime: { fontSize: 11, fontFamily: "Inter_400Regular" },
  labelInput: { fontSize: 14, fontFamily: "Inter_700Bold", borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, flex: 1 },
  vPreview: { fontSize: 13, lineHeight: 21, fontFamily: "Inter_400Regular", paddingHorizontal: 14, paddingBottom: 4 },
  vExpand: { fontSize: 11, fontFamily: "Inter_500Medium", paddingHorizontal: 14, paddingBottom: 10 },
  vActions: { flexDirection: "row", borderTopWidth: 1 },
  vAction: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 11 },
  vActionText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  generateMoreBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderWidth: 1, marginTop: 4 },
  generateMoreText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  // empty
  empty: { flex: 1, alignItems: "center", paddingTop: 80, paddingHorizontal: 32, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, borderWidth: 1, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular", textAlign: "center" },
  emptyBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 28, marginTop: 12 },
  emptyBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
});
