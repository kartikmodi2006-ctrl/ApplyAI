import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Modal,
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
import { useTracker, JOB_STATUSES, TrackerJob, JobStatus } from "@/context/TrackerContext";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

function scoreColor(s: number, colors: ReturnType<typeof useColors>) {
  if (s >= 75) return colors.success;
  if (s >= 50) return colors.primary;
  return colors.destructive;
}

function statusInfo(key: JobStatus) {
  return JOB_STATUSES.find(s => s.key === key) ?? JOB_STATUSES[0];
}

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function JobCard({ job, onPress }: { job: TrackerJob; onPress: () => void }) {
  const colors = useColors();
  const sc = scoreColor(job.matchScore, colors);
  const status = statusInfo(job.status);

  return (
    <TouchableOpacity
      style={[styles.jobCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.jobCardTop}>
        <View style={[styles.scorePill, { backgroundColor: `${sc}15`, borderColor: `${sc}35` }]}>
          <Text style={[styles.scorePillText, { color: sc }]}>{job.matchScore}%</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: `${status.color}15`, borderColor: `${status.color}35` }]}>
          <Text style={[styles.statusPillText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>
      <Text style={[styles.jobTitle, { color: colors.foreground }]} numberOfLines={2}>{job.jobTitle}</Text>
      <Text style={[styles.company, { color: colors.mutedForeground }]}>{job.company}</Text>
      {!!job.notes && (
        <Text style={[styles.notes, { color: colors.mutedForeground }]} numberOfLines={2}>{job.notes}</Text>
      )}
      <Text style={[styles.date, { color: colors.mutedForeground }]}>Added {formatDate(job.createdAt)}</Text>
    </TouchableOpacity>
  );
}

function JobDetailModal({
  job,
  visible,
  onClose,
  onUpdate,
  onDelete,
}: {
  job: TrackerJob | null;
  visible: boolean;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<TrackerJob>) => void;
  onDelete: (id: string) => void;
}) {
  const colors = useColors();
  const [notes, setNotes] = useState(job?.notes ?? "");
  const [editingNotes, setEditingNotes] = useState(false);

  if (!job) return null;

  function handleStatusChange(status: JobStatus) {
    if (!job) return;
    if (Platform.OS !== "web") Haptics.selectionAsync();
    onUpdate(job.id, { status });
  }

  function handleSaveNotes() {
    if (!job) return;
    onUpdate(job.id, { notes });
    setEditingNotes(false);
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleDelete() {
    Alert.alert("Remove job", "Remove this job from your tracker?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => { onDelete(job.id); onClose(); } },
    ]);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modal, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose} hitSlop={8}>
            <Feather name="x" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>Job Details</Text>
          <TouchableOpacity onPress={handleDelete} hitSlop={8}>
            <Feather name="trash-2" size={17} color={colors.destructive} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.modalContent}>
          <Text style={[styles.modalJobTitle, { color: colors.foreground }]}>{job.jobTitle}</Text>
          <Text style={[styles.modalCompany, { color: colors.mutedForeground }]}>{job.company}</Text>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>STATUS</Text>
          <View style={styles.statusGrid}>
            {JOB_STATUSES.map(s => (
              <TouchableOpacity
                key={s.key}
                style={[
                  styles.statusChip,
                  {
                    borderColor: job.status === s.key ? s.color : colors.border,
                    backgroundColor: job.status === s.key ? `${s.color}18` : colors.card,
                    borderRadius: colors.radius,
                  },
                ]}
                onPress={() => handleStatusChange(s.key as JobStatus)}
              >
                <Text style={[styles.statusChipText, { color: job.status === s.key ? s.color : colors.mutedForeground }]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.notesHeader}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>NOTES</Text>
            {!editingNotes ? (
              <TouchableOpacity onPress={() => setEditingNotes(true)}>
                <Feather name="edit-2" size={14} color={colors.primary} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={handleSaveNotes}>
                <Text style={[styles.saveText, { color: colors.primary }]}>Save</Text>
              </TouchableOpacity>
            )}
          </View>

          {editingNotes ? (
            <TextInput
              style={[styles.notesInput, { color: colors.foreground, borderColor: colors.primary + "50", backgroundColor: colors.card }]}
              value={notes}
              onChangeText={setNotes}
              multiline
              autoFocus
              placeholder="Add notes, contacts, links..."
              placeholderTextColor={colors.mutedForeground}
            />
          ) : (
            <TouchableOpacity onPress={() => setEditingNotes(true)}>
              <Text style={[styles.notesText, { color: job.notes ? colors.foreground : colors.mutedForeground }]}>
                {job.notes || "Tap to add notes, contacts, links..."}
              </Text>
            </TouchableOpacity>
          )}

          {(job.salaryMin || job.salaryMax) && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ESTIMATED SALARY</Text>
              <Text style={[styles.salaryBig, { color: colors.primary }]}>
                ${job.salaryMin?.toLocaleString()} – ${job.salaryMax?.toLocaleString()}
              </Text>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function TrackerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { jobs, updateJob, deleteJob } = useTracker();
  const [filterStatus, setFilterStatus] = useState<JobStatus | "all">("all");
  const [selectedJob, setSelectedJob] = useState<TrackerJob | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const filtered = filterStatus === "all" ? jobs : jobs.filter(j => j.status === filterStatus);

  const counts = JOB_STATUSES.reduce((acc, s) => {
    acc[s.key] = jobs.filter(j => j.status === s.key).length;
    return acc;
  }, {} as Record<JobStatus, number>);

  function openJob(job: TrackerJob) {
    setSelectedJob(job);
    setModalVisible(true);
    if (Platform.OS !== "web") Haptics.selectionAsync();
  }

  function handleUpdate(id: string, updates: Partial<TrackerJob>) {
    updateJob(id, updates);
    setSelectedJob(prev => prev ? { ...prev, ...updates } : prev);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Job Tracker</Text>
        <Text style={[styles.jobCount, { color: colors.mutedForeground }]}>{jobs.length} jobs</Text>
      </View>

      {/* Summary bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.summaryBar, { borderBottomColor: colors.border }]}
        contentContainerStyle={styles.summaryContent}
      >
        <TouchableOpacity
          style={[styles.summaryChip, { borderColor: filterStatus === "all" ? colors.primary : colors.border, backgroundColor: filterStatus === "all" ? `${colors.primary}18` : "transparent" }]}
          onPress={() => setFilterStatus("all")}
        >
          <Text style={[styles.summaryChipText, { color: filterStatus === "all" ? colors.primary : colors.mutedForeground }]}>All ({jobs.length})</Text>
        </TouchableOpacity>
        {JOB_STATUSES.filter(s => counts[s.key] > 0).map(s => (
          <TouchableOpacity
            key={s.key}
            style={[styles.summaryChip, { borderColor: filterStatus === s.key ? s.color : colors.border, backgroundColor: filterStatus === s.key ? `${s.color}18` : "transparent" }]}
            onPress={() => setFilterStatus(s.key)}
          >
            <Text style={[styles.summaryChipText, { color: filterStatus === s.key ? s.color : colors.mutedForeground }]}>
              {s.label} ({counts[s.key]})
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: botPad + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {jobs.length === 0 ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="briefcase" size={28} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No jobs tracked yet</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Analyze a job and tap "Track This Job" to start tracking your applications.
            </Text>
            <TouchableOpacity
              style={[styles.startBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={() => router.replace("/")}
            >
              <Text style={[styles.startBtnText, { color: colors.primaryForeground }]}>Analyze a Job</Text>
              <Feather name="arrow-right" size={15} color={colors.primaryForeground} />
            </TouchableOpacity>
          </View>
        ) : filtered.length === 0 ? (
          <Text style={[styles.noMatch, { color: colors.mutedForeground }]}>No jobs with this status.</Text>
        ) : (
          filtered.map(job => (
            <JobCard key={job.id} job={job} onPress={() => openJob(job)} />
          ))
        )}
      </ScrollView>

      <JobDetailModal
        job={selectedJob}
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onUpdate={handleUpdate}
        onDelete={deleteJob}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontFamily: "Inter_700Bold" },
  jobCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  summaryBar: { borderBottomWidth: 1, maxHeight: 52 },
  summaryContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: "row" },
  summaryChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1 },
  summaryChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  content: { paddingHorizontal: 16, paddingTop: 16 },
  jobCard: { padding: 16, borderWidth: 1, marginBottom: 10, gap: 6 },
  jobCardTop: { flexDirection: "row", gap: 8, marginBottom: 4 },
  scorePill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12, borderWidth: 1 },
  scorePillText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  statusPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12, borderWidth: 1 },
  statusPillText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  jobTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 21 },
  company: { fontSize: 13, fontFamily: "Inter_400Regular" },
  notes: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  date: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  empty: { alignItems: "center", paddingTop: 80, paddingHorizontal: 32, gap: 12 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, borderWidth: 1, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular", textAlign: "center" },
  startBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 28, marginTop: 12 },
  startBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  noMatch: { textAlign: "center", fontSize: 14, marginTop: 60, fontFamily: "Inter_400Regular" },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 20, borderBottomWidth: 1, paddingTop: 24 },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  modalContent: { padding: 20, paddingBottom: 60 },
  modalJobTitle: { fontSize: 20, fontFamily: "Inter_700Bold", lineHeight: 27, marginBottom: 4 },
  modalCompany: { fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 24 },
  sectionLabel: { fontSize: 10, letterSpacing: 2, fontFamily: "Inter_600SemiBold", marginBottom: 12 },
  statusGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  statusChip: { paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1 },
  statusChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  divider: { height: 1, marginVertical: 20 },
  notesHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  notesInput: { borderWidth: 1, borderRadius: 8, padding: 14, fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular", minHeight: 120, textAlignVertical: "top" },
  notesText: { fontSize: 14, lineHeight: 22, fontFamily: "Inter_400Regular" },
  saveText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  salaryBig: { fontSize: 24, fontFamily: "Inter_700Bold" },
});
