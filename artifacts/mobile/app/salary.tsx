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
import { benchmarkSalary } from "@/lib/api";
import { SectionCard } from "@/components/SectionCard";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface SalaryResult {
  title: string;
  location: string;
  seniority: string;
  percentiles: { p25: number; p50: number; p75: number; p90: number };
  totalComp: { base: number; bonusPct: number; equityAnnual: number; signingBonus: number };
  marketPosition: string | null;
  locationMultiplier: number;
  topPayingCompanies: string[];
  higherPayingTitles: { title: string; avgBase: number; reason: string }[];
  keyPayFactors: { factor: string; impact: "low" | "medium" | "high"; tip: string }[];
  negotiationTips: string[];
  demandTrend: "growing" | "stable" | "declining";
  demandNote: string;
}

const EXPERIENCE_OPTIONS = [
  { label: "0–1 yrs", value: 0 },
  { label: "1–3 yrs", value: 2 },
  { label: "3–5 yrs", value: 4 },
  { label: "5–8 yrs", value: 6 },
  { label: "8–12 yrs", value: 10 },
  { label: "12+ yrs", value: 14 },
];

const INDUSTRIES = ["Tech", "Finance", "Healthcare", "Consulting", "Retail", "Media", "Government", "Other"];

function fmt(n: number) {
  if (n >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n}`;
}

function fmtFull(n: number) {
  return `$${n.toLocaleString()}`;
}

export default function SalaryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("");
  const [yearsExp, setYearsExp] = useState<number | null>(null);
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState("");
  const [currentSalary, setCurrentSalary] = useState("");
  const [result, setResult] = useState<SalaryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;
  const ready = title.trim().length > 1 && yearsExp !== null && location.trim().length > 1;

  async function handleBenchmark() {
    if (!ready) { setError("Fill in role, experience, and location to continue."); return; }
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const data = await benchmarkSalary(
        title.trim(),
        yearsExp!,
        location.trim(),
        industry || undefined,
        currentSalary ? parseInt(currentSalary.replace(/\D/g, ""), 10) : undefined
      );
      setResult(data);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Benchmarking failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const impactColor = { low: colors.mutedForeground, medium: colors.primary, high: colors.success };
  const trendColor = { growing: colors.success, stable: colors.primary, declining: colors.destructive };
  const trendIcon: Record<string, keyof typeof Feather.glyphMap> = {
    growing: "trending-up", stable: "minus", declining: "trending-down"
  };

  function marketPositionColor(pos: string) {
    if (pos.includes("underpaid")) return colors.destructive;
    if (pos.includes("fair")) return colors.primary;
    if (pos.includes("competitive")) return colors.success;
    if (pos.includes("above_market")) return "#4ADE80";
    return colors.mutedForeground;
  }

  function marketPositionLabel(pos: string) {
    if (pos.includes("underpaid")) return "Underpaid";
    if (pos.includes("fair")) return "Fair";
    if (pos.includes("competitive")) return "Competitive";
    if (pos.includes("above_market")) return "Above Market";
    return pos;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Salary Benchmarks</Text>
        {result ? (
          <TouchableOpacity onPress={() => { setResult(null); setTitle(""); setYearsExp(null); setLocation(""); setIndustry(""); setCurrentSalary(""); }} hitSlop={8}>
            <Feather name="refresh-cw" size={17} color={colors.mutedForeground} />
          </TouchableOpacity>
        ) : <View style={{ width: 20 }} />}
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        {!result && !loading && (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, { paddingBottom: botPad + 40 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Job Title */}
            <Text style={[styles.label, { color: colors.mutedForeground }]}>JOB TITLE</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground, backgroundColor: colors.card, borderColor: title.trim() ? `${colors.primary}40` : colors.border }]}
              placeholder="e.g. Senior Software Engineer"
              placeholderTextColor={colors.mutedForeground}
              value={title}
              onChangeText={v => { setTitle(v); setError(""); }}
              returnKeyType="next"
            />

            {/* Experience */}
            <Text style={[styles.label, { color: colors.mutedForeground }]}>YEARS OF EXPERIENCE</Text>
            <View style={styles.chipRow}>
              {EXPERIENCE_OPTIONS.map(opt => (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: yearsExp === opt.value ? `${colors.primary}18` : colors.card,
                      borderColor: yearsExp === opt.value ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => { setYearsExp(opt.value); setError(""); if (Platform.OS !== "web") Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.chipText, { color: yearsExp === opt.value ? colors.primary : colors.mutedForeground }]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Location */}
            <Text style={[styles.label, { color: colors.mutedForeground }]}>LOCATION</Text>
            <TextInput
              style={[styles.input, { color: colors.foreground, backgroundColor: colors.card, borderColor: location.trim() ? `${colors.primary}40` : colors.border }]}
              placeholder="e.g. San Francisco, CA or Remote"
              placeholderTextColor={colors.mutedForeground}
              value={location}
              onChangeText={v => { setLocation(v); setError(""); }}
              returnKeyType="next"
            />

            {/* Industry */}
            <Text style={[styles.label, { color: colors.mutedForeground }]}>INDUSTRY <Text style={[styles.optional, { color: colors.mutedForeground }]}>(optional)</Text></Text>
            <View style={styles.chipRow}>
              {INDUSTRIES.map(ind => (
                <TouchableOpacity
                  key={ind}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: industry === ind ? `${colors.primary}18` : colors.card,
                      borderColor: industry === ind ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => { setIndustry(prev => prev === ind ? "" : ind); if (Platform.OS !== "web") Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.chipText, { color: industry === ind ? colors.primary : colors.mutedForeground }]}>{ind}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Current salary */}
            <Text style={[styles.label, { color: colors.mutedForeground }]}>CURRENT SALARY <Text style={[styles.optional, { color: colors.mutedForeground }]}>(optional — get market position)</Text></Text>
            <TextInput
              style={[styles.input, { color: colors.foreground, backgroundColor: colors.card, borderColor: currentSalary ? `${colors.primary}40` : colors.border }]}
              placeholder="e.g. 95000"
              placeholderTextColor={colors.mutedForeground}
              value={currentSalary}
              onChangeText={v => setCurrentSalary(v.replace(/[^0-9]/g, ""))}
              keyboardType="number-pad"
            />
            {!!currentSalary && (
              <Text style={[styles.salaryPreview, { color: colors.mutedForeground }]}>{fmtFull(parseInt(currentSalary, 10))}/year</Text>
            )}

            {!!error && (
              <View style={[styles.errorBox, { backgroundColor: "rgba(248,113,113,0.08)", borderColor: "rgba(248,113,113,0.25)" }]}>
                <Feather name="alert-circle" size={13} color={colors.destructive} />
                <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: ready ? colors.primary : colors.card, borderRadius: colors.radius, borderWidth: ready ? 0 : 1, borderColor: colors.border }]}
              onPress={handleBenchmark}
              activeOpacity={0.85}
            >
              <Feather name="dollar-sign" size={16} color={ready ? colors.primaryForeground : colors.mutedForeground} />
              <Text style={[styles.btnText, { color: ready ? colors.primaryForeground : colors.mutedForeground }]}>
                Get Salary Benchmark
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {loading && (
          <View style={styles.loadingScreen}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={[styles.loadingTitle, { color: colors.foreground }]}>Benchmarking your salary...</Text>
            <Text style={[styles.loadingSub, { color: colors.mutedForeground }]}>Analyzing market rates across companies, locations, and experience levels</Text>
          </View>
        )}

        {result && !loading && (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero card */}
            <SectionCard style={styles.heroCard}>
              <View style={styles.heroMeta}>
                <Text style={[styles.heroTitle, { color: colors.foreground }]}>{result.title}</Text>
                <View style={styles.heroBadges}>
                  <View style={[styles.badge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>{result.seniority}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                    <Feather name="map-pin" size={10} color={colors.mutedForeground} />
                    <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>{result.location}</Text>
                  </View>
                  {result.demandTrend && (
                    <View style={[styles.badge, { backgroundColor: `${trendColor[result.demandTrend]}12`, borderColor: `${trendColor[result.demandTrend]}30` }]}>
                      <Feather name={trendIcon[result.demandTrend]} size={10} color={trendColor[result.demandTrend]} />
                      <Text style={[styles.badgeText, { color: trendColor[result.demandTrend] }]}>{result.demandTrend}</Text>
                    </View>
                  )}
                </View>
                {result.demandNote && (
                  <Text style={[styles.demandNote, { color: colors.mutedForeground }]}>{result.demandNote}</Text>
                )}
              </View>

              {/* Percentile bar */}
              <View style={styles.percentilesWrap}>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>BASE SALARY — MARKET RANGE</Text>
                <PercentileBar p25={result.percentiles.p25} p50={result.percentiles.p50} p75={result.percentiles.p75} p90={result.percentiles.p90} colors={colors} />
              </View>

              {/* Market position */}
              {result.marketPosition && result.marketPosition !== "null" && (() => {
                const pos = result.marketPosition;
                const col = marketPositionColor(pos);
                return (
                  <View style={[styles.positionBanner, { backgroundColor: `${col}10`, borderColor: `${col}30` }]}>
                    <Feather name="info" size={14} color={col} />
                    <View style={styles.positionContent}>
                      <Text style={[styles.positionLabel, { color: col }]}>
                        {marketPositionLabel(pos)} — {fmtFull(parseInt(currentSalary, 10))}/yr vs. {fmtFull(result.percentiles.p50)} median
                      </Text>
                      {pos.includes("—") && (
                        <Text style={[styles.positionNote, { color: colors.mutedForeground }]}>{pos.split("—").slice(1).join("—").trim()}</Text>
                      )}
                    </View>
                  </View>
                );
              })()}
            </SectionCard>

            {/* Total comp */}
            <SectionCard>
              <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>TOTAL COMPENSATION (MEDIAN)</Text>
              <View style={styles.compGrid}>
                <CompBox label="Base" value={fmtFull(result.totalComp.base)} color={colors.primary} colors={colors} />
                {result.totalComp.bonusPct > 0 && (
                  <CompBox label={`Bonus (~${result.totalComp.bonusPct}%)`} value={fmtFull(Math.round(result.totalComp.base * result.totalComp.bonusPct / 100))} color="#A78BFA" colors={colors} />
                )}
                {result.totalComp.equityAnnual > 0 && (
                  <CompBox label="Equity/yr" value={fmtFull(result.totalComp.equityAnnual)} color={colors.success} colors={colors} />
                )}
                {result.totalComp.signingBonus > 0 && (
                  <CompBox label="Signing" value={fmtFull(result.totalComp.signingBonus)} color="#FB923C" colors={colors} />
                )}
              </View>
              {(result.totalComp.bonusPct > 0 || result.totalComp.equityAnnual > 0) && (
                <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
                  <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>ESTIMATED TOTAL COMP</Text>
                  <Text style={[styles.totalValue, { color: colors.primary }]}>
                    {fmtFull(result.totalComp.base + Math.round(result.totalComp.base * result.totalComp.bonusPct / 100) + result.totalComp.equityAnnual)}
                  </Text>
                </View>
              )}
            </SectionCard>

            {/* Negotiation tips */}
            {result.negotiationTips.length > 0 && (
              <SectionCard>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>NEGOTIATION TALKING POINTS</Text>
                {result.negotiationTips.map((tip, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Feather name="arrow-right" size={13} color={colors.primary} />
                    <Text style={[styles.bulletText, { color: colors.foreground }]}>{tip}</Text>
                  </View>
                ))}
              </SectionCard>
            )}

            {/* Key pay factors */}
            {result.keyPayFactors.length > 0 && (
              <SectionCard>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>WHAT MOVES YOUR PAY</Text>
                {result.keyPayFactors.map((f, i) => (
                  <View key={i} style={[styles.factorRow, { borderBottomColor: colors.border }]}>
                    <View style={styles.factorHeader}>
                      <Text style={[styles.factorName, { color: colors.foreground }]}>{f.factor}</Text>
                      <View style={[styles.impactBadge, { backgroundColor: `${impactColor[f.impact]}15` }]}>
                        <Text style={[styles.impactText, { color: impactColor[f.impact] }]}>{f.impact.toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={[styles.factorTip, { color: colors.mutedForeground }]}>{f.tip}</Text>
                  </View>
                ))}
              </SectionCard>
            )}

            {/* Higher paying titles */}
            {result.higherPayingTitles.length > 0 && (
              <SectionCard>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>TITLES THAT PAY MORE</Text>
                {result.higherPayingTitles.map((t, i) => (
                  <View key={i} style={[styles.titleRow, { borderBottomColor: colors.border }]}>
                    <View style={styles.titleLeft}>
                      <Text style={[styles.titleName, { color: colors.foreground }]}>{t.title}</Text>
                      <Text style={[styles.titleReason, { color: colors.mutedForeground }]}>{t.reason}</Text>
                    </View>
                    <Text style={[styles.titleSalary, { color: colors.success }]}>{fmt(t.avgBase)}</Text>
                  </View>
                ))}
              </SectionCard>
            )}

            {/* Top paying companies */}
            {result.topPayingCompanies.length > 0 && (
              <SectionCard>
                <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>TOP-PAYING COMPANIES FOR THIS ROLE</Text>
                <View style={styles.companyGrid}>
                  {result.topPayingCompanies.map((c, i) => (
                    <View key={i} style={[styles.companyChip, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                      <Text style={[styles.companyText, { color: colors.foreground }]}>{c}</Text>
                    </View>
                  ))}
                </View>
              </SectionCard>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

function PercentileBar({
  p25, p50, p75, p90, colors,
}: {
  p25: number; p50: number; p75: number; p90: number;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  const min = p25;
  const max = p90;
  const range = max - min;
  const pct = (v: number) => `${((v - min) / range) * 100}%`;

  return (
    <View style={pStyles.wrap}>
      <View style={[pStyles.track, { backgroundColor: colors.muted }]}>
        <View style={[pStyles.fill, { left: pct(p25), right: `${100 - ((p90 - min) / range) * 100}%`, backgroundColor: `${colors.primary}30` }]} />
        <View style={[pStyles.fill, { left: pct(p50), right: `${100 - ((p75 - min) / range) * 100}%`, backgroundColor: `${colors.primary}60` }]} />
        <View style={[pStyles.median, { left: pct(p50), backgroundColor: colors.primary }]} />
      </View>
      <View style={pStyles.labels}>
        {[{ v: p25, label: "25th" }, { v: p50, label: "Median" }, { v: p75, label: "75th" }, { v: p90, label: "90th" }].map(({ v, label }) => (
          <View key={label} style={[pStyles.labelItem, { left: pct(v) }]}>
            <Text style={[pStyles.labelVal, { color: label === "Median" ? colors.primary : colors.foreground }]}>{fmt(v)}</Text>
            <Text style={[pStyles.labelName, { color: colors.mutedForeground }]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function CompBox({ label, value, color, colors }: { label: string; value: string; color: string; colors: any }) {
  return (
    <View style={[cStyles.box, { backgroundColor: `${color}10`, borderColor: `${color}25` }]}>
      <Text style={[cStyles.val, { color }]}>{value}</Text>
      <Text style={[cStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  content: { paddingHorizontal: 16, paddingTop: 20 },
  label: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 10 },
  optional: { fontSize: 9, letterSpacing: 1, fontFamily: "Inter_400Regular" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 20 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  salaryPreview: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: -14, marginBottom: 14 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 14 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, marginTop: 4 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 0.3 },
  loadingScreen: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 },
  loadingTitle: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  loadingSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  heroCard: { marginBottom: 12 },
  heroMeta: { marginBottom: 16 },
  heroTitle: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 10 },
  heroBadges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  demandNote: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular", marginTop: 10 },
  percentilesWrap: { marginBottom: 12 },
  sectionTitle: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  positionBanner: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 8, borderWidth: 1, marginTop: 4 },
  positionContent: { flex: 1 },
  positionLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  positionNote: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 3, lineHeight: 18 },
  compGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, paddingTop: 14, marginTop: 4 },
  totalLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold" },
  totalValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 11 },
  bulletText: { fontSize: 13, lineHeight: 20, fontFamily: "Inter_400Regular", flex: 1 },
  factorRow: { paddingVertical: 13, borderBottomWidth: 1 },
  factorHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  factorName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  impactBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  impactText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  factorTip: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular" },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13, borderBottomWidth: 1 },
  titleLeft: { flex: 1, paddingRight: 12 },
  titleName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  titleReason: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  titleSalary: { fontSize: 15, fontFamily: "Inter_700Bold" },
  companyGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  companyChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  companyText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

const pStyles = StyleSheet.create({
  wrap: { paddingBottom: 48 },
  track: { height: 8, borderRadius: 4, position: "relative", overflow: "hidden" },
  fill: { position: "absolute", top: 0, bottom: 0 },
  median: { position: "absolute", top: -3, width: 3, height: 14, borderRadius: 2 },
  labels: { position: "relative", height: 40, marginTop: 6 },
  labelItem: { position: "absolute", alignItems: "center", transform: [{ translateX: -20 }] },
  labelVal: { fontSize: 12, fontFamily: "Inter_700Bold" },
  labelName: { fontSize: 10, fontFamily: "Inter_400Regular" },
});

const cStyles = StyleSheet.create({
  box: { borderRadius: 10, borderWidth: 1, padding: 14, minWidth: "46%", flexGrow: 1, alignItems: "center", gap: 4 },
  val: { fontSize: 17, fontFamily: "Inter_700Bold" },
  label: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
