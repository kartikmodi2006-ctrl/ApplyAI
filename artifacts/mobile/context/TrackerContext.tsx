import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "@applyai_tracker";

export type JobStatus =
  | "bookmarked"
  | "applied"
  | "phone_screen"
  | "interview"
  | "offer"
  | "rejected";

export const JOB_STATUSES: { key: JobStatus; label: string; color: string }[] = [
  { key: "bookmarked", label: "Bookmarked", color: "#555555" },
  { key: "applied", label: "Applied", color: "#3B82F6" },
  { key: "phone_screen", label: "Phone Screen", color: "#A78BFA" },
  { key: "interview", label: "Interview", color: "#E8FF47" },
  { key: "offer", label: "Offer", color: "#4ADE80" },
  { key: "rejected", label: "Rejected", color: "#F87171" },
];

export interface TrackerJob {
  id: string;
  jobTitle: string;
  company: string;
  matchScore: number;
  status: JobStatus;
  notes: string;
  salaryMin?: number;
  salaryMax?: number;
  createdAt: number;
  updatedAt: number;
}

interface TrackerContextValue {
  jobs: TrackerJob[];
  addJob: (job: Omit<TrackerJob, "id" | "createdAt" | "updatedAt">) => Promise<TrackerJob>;
  updateJob: (id: string, updates: Partial<TrackerJob>) => Promise<void>;
  deleteJob: (id: string) => Promise<void>;
  loading: boolean;
}

const TrackerContext = createContext<TrackerContextValue | null>(null);

export function extractCompany(jobDesc: string): string {
  const lines = jobDesc.split("\n").map(l => l.trim()).filter(Boolean);
  const companyPatterns = [
    /^(?:company|employer|about us|about the company)[:\s]+(.+)/i,
    /^at\s+([A-Z][A-Za-z0-9\s&.,]+),/,
    /^([A-Z][A-Za-z0-9\s&.]+)\s+is (?:looking|hiring|seeking)/i,
  ];
  for (const line of lines.slice(0, 10)) {
    for (const pat of companyPatterns) {
      const m = line.match(pat);
      if (m && m[1] && m[1].length < 60) return m[1].trim();
    }
  }
  return "Company";
}

export function TrackerProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<TrackerJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => { if (raw) setJobs(JSON.parse(raw)); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persist = useCallback(async (next: TrackerJob[]) => {
    setJobs(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const addJob = useCallback(async (job: Omit<TrackerJob, "id" | "createdAt" | "updatedAt">) => {
    const newJob: TrackerJob = {
      ...job,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setJobs(prev => {
      const next = [newJob, ...prev];
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return newJob;
  }, []);

  const updateJob = useCallback(async (id: string, updates: Partial<TrackerJob>) => {
    setJobs(prev => {
      const next = prev.map(j => j.id === id ? { ...j, ...updates, updatedAt: Date.now() } : j);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const deleteJob = useCallback(async (id: string) => {
    setJobs(prev => {
      const next = prev.filter(j => j.id !== id);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return (
    <TrackerContext.Provider value={{ jobs, addJob, updateJob, deleteJob, loading }}>
      {children}
    </TrackerContext.Provider>
  );
}

export function useTracker() {
  const ctx = useContext(TrackerContext);
  if (!ctx) throw new Error("useTracker must be used inside TrackerProvider");
  return ctx;
}
