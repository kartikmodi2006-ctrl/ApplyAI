import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useHistory } from "@/context/HistoryContext";
import { useTracker } from "@/context/TrackerContext";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

function SettingsRow({
  icon,
  label,
  sublabel,
  iconColor,
  onPress,
  destructive,
  value,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  sublabel?: string;
  iconColor?: string;
  onPress?: () => void;
  destructive?: boolean;
  value?: string;
}) {
  const colors = useColors();
  const rowColor = destructive ? colors.destructive : iconColor ?? colors.primary;

  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.rowIcon, { backgroundColor: `${rowColor}18` }]}>
        <Feather name={icon} size={16} color={rowColor} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: destructive ? colors.destructive : colors.foreground }]}>{label}</Text>
        {sublabel && <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{sublabel}</Text>}
      </View>
      {value ? (
        <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>{value}</Text>
      ) : onPress ? (
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      ) : null}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { entries, clearAll: clearHistory } = useHistory();
  const { jobs, deleteJob } = useTracker();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  function handleClearHistory() {
    Alert.alert(
      "Clear Analysis History",
      `Delete all ${entries.length} saved analyses? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear History",
          style: "destructive",
          onPress: async () => {
            await clearHistory();
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  function handleClearTracker() {
    Alert.alert(
      "Clear Job Tracker",
      `Remove all ${jobs.length} tracked jobs? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear Tracker",
          style: "destructive",
          onPress: () => {
            jobs.forEach(j => deleteJob(j.id));
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  function handleResetOnboarding() {
    Alert.alert("Reset Onboarding", "View the intro screens again on next launch?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        onPress: async () => {
          await AsyncStorage.removeItem("@applyai_onboarded");
          if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        },
      },
    ]);
  }

  function handleClearAll() {
    Alert.alert(
      "Clear All Data",
      "This will delete your entire history and tracker. Cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Everything",
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.multiRemove(["@applyai_history", "@applyai_tracker"]);
            await clearHistory();
            jobs.forEach(j => deleteJob(j.id));
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* App info */}
        <View style={styles.appInfo}>
          <View style={[styles.appIcon, { backgroundColor: `${colors.primary}18`, borderColor: `${colors.primary}30` }]}>
            <Text style={[styles.appIconText, { color: colors.primary }]}>▲</Text>
          </View>
          <Text style={[styles.appName, { color: colors.foreground }]}>ApplyAI</Text>
          <Text style={[styles.appVersion, { color: colors.mutedForeground }]}>Version 1.0.0</Text>
        </View>

        {/* Data section */}
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>DATA</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <SettingsRow
            icon="clock"
            label="Analysis History"
            sublabel="Saved analyses"
            iconColor={colors.primary}
            value={`${entries.length} saved`}
            onPress={() => router.push("/history")}
          />
          <SettingsRow
            icon="briefcase"
            label="Job Tracker"
            sublabel="Tracked applications"
            iconColor="#3B82F6"
            value={`${jobs.length} jobs`}
            onPress={() => router.push("/tracker")}
          />
          <SettingsRow
            icon="mail"
            label="Cover Letter Library"
            sublabel="All versions across every job"
            iconColor="#4ADE80"
            value={`${entries.filter(e => e.coverLetterVersions?.length > 0).length} jobs`}
            onPress={() => router.push("/cover-letters")}
          />
        </View>

        {/* Tools section */}
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>TOOLS</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <SettingsRow
            icon="file-text"
            label="Resume Score"
            sublabel="Objective health score — no job needed"
            iconColor="#E8FF47"
            onPress={() => router.push("/resume-score")}
          />
          <SettingsRow
            icon="edit-3"
            label="Bullet Rewriter"
            sublabel="Tailor resume bullets to any job"
            iconColor="#A78BFA"
            onPress={() => router.push("/rewrite")}
          />
          <SettingsRow
            icon="target"
            label="Interview Prep"
            sublabel="Personalized Q&A for any role"
            iconColor="#FB923C"
            onPress={() => router.push("/interview")}
          />
          <SettingsRow
            icon="linkedin"
            label="LinkedIn Optimizer"
            sublabel="Headline, About, and skills"
            iconColor="#0A66C2"
            onPress={() => router.push("/linkedin")}
          />
          <SettingsRow
            icon="mail"
            label="Email Generator"
            sublabel="Follow-up and negotiation emails"
            iconColor="#4ADE80"
            onPress={() => router.push("/email")}
          />
          <SettingsRow
            icon="dollar-sign"
            label="Salary Benchmarks"
            sublabel="Market rates, total comp & negotiation tips"
            iconColor="#FB923C"
            onPress={() => router.push("/salary")}
          />
        </View>

        {/* Manage section */}
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>MANAGE</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          <SettingsRow
            icon="refresh-ccw"
            label="Reset Onboarding"
            sublabel="View intro screens again"
            iconColor={colors.mutedForeground}
            onPress={handleResetOnboarding}
          />
          <SettingsRow
            icon="trash-2"
            label="Clear History"
            destructive
            onPress={entries.length > 0 ? handleClearHistory : undefined}
          />
          <SettingsRow
            icon="trash-2"
            label="Clear Job Tracker"
            destructive
            onPress={jobs.length > 0 ? handleClearTracker : undefined}
          />
          <SettingsRow
            icon="alert-triangle"
            label="Clear All Data"
            destructive
            onPress={handleClearAll}
          />
        </View>

        <Text style={[styles.footer, { color: colors.mutedForeground }]}>
          ApplyAI uses Replit AI Integrations to power all AI features. Charges are billed to your Replit account credits.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  content: { paddingHorizontal: 16, paddingTop: 24 },
  appInfo: { alignItems: "center", marginBottom: 32, gap: 8 },
  appIcon: { width: 72, height: 72, borderRadius: 20, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  appIconText: { fontSize: 28, fontFamily: "Inter_700Bold" },
  appName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  appVersion: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 10, marginTop: 4 },
  section: { borderWidth: 1, marginBottom: 24, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 16, gap: 14, borderBottomWidth: 1 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  rowSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  rowValue: { fontSize: 12, fontFamily: "Inter_400Regular" },
  footer: { fontSize: 12, lineHeight: 18, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 8 },
});
