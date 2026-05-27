import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnalysisResult } from "./AnalysisContext";

const STORAGE_KEY = "@applyai_history";
const MAX_HISTORY = 20;

export interface CoverLetterVersion {
  id: string;
  text: string;
  label: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  jobTitle: string;
  jobDesc: string;
  resume: string;
  analysis: AnalysisResult;
  coverLetter: string;
  coverLetterVersions: CoverLetterVersion[];
  createdAt: number;
}

interface HistoryContextValue {
  entries: HistoryEntry[];
  saveEntry: (entry: Omit<HistoryEntry, "id" | "createdAt" | "coverLetterVersions">) => Promise<string>;
  deleteEntry: (id: string) => Promise<void>;
  addCoverLetterVersion: (entryId: string, text: string) => Promise<void>;
  updateVersionLabel: (entryId: string, versionId: string, label: string) => Promise<void>;
  deleteCoverLetterVersion: (entryId: string, versionId: string) => Promise<void>;
  clearAll: () => Promise<void>;
  loading: boolean;
}

const HistoryContext = createContext<HistoryContextValue | null>(null);

export function extractJobTitle(jobDesc: string): string {
  const lines = jobDesc.split("\n").map(l => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (line.length > 4 && line.length < 80 && !/^https?:\/\//.test(line)) {
      return line.replace(/[*#_]+/g, "").trim();
    }
  }
  return "Job Position";
}

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw) {
          const parsed: HistoryEntry[] = JSON.parse(raw);
          // migrate old entries that lack coverLetterVersions
          const migrated = parsed.map(e => ({
            ...e,
            coverLetterVersions: e.coverLetterVersions ?? (
              e.coverLetter
                ? [{ id: `${e.id}-v1`, text: e.coverLetter, label: "Version 1", createdAt: e.createdAt }]
                : []
            ),
          }));
          setEntries(migrated);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persist = useCallback(async (next: HistoryEntry[]) => {
    setEntries(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const saveEntry = useCallback(async (entry: Omit<HistoryEntry, "id" | "createdAt" | "coverLetterVersions">): Promise<string> => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const versions: CoverLetterVersion[] = entry.coverLetter
      ? [{ id: `${id}-v1`, text: entry.coverLetter, label: "Version 1", createdAt: Date.now() }]
      : [];
    const newEntry: HistoryEntry = { ...entry, id, createdAt: Date.now(), coverLetterVersions: versions };
    setEntries(prev => {
      const next = [newEntry, ...prev].slice(0, MAX_HISTORY);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return id;
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    setEntries(prev => {
      const next = prev.filter(e => e.id !== id);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const addCoverLetterVersion = useCallback(async (entryId: string, text: string) => {
    setEntries(prev => {
      const next = prev.map(e => {
        if (e.id !== entryId) return e;
        const vNum = (e.coverLetterVersions?.length ?? 0) + 1;
        const version: CoverLetterVersion = {
          id: `${entryId}-v${vNum}-${Date.now()}`,
          text,
          label: `Version ${vNum}`,
          createdAt: Date.now(),
        };
        return {
          ...e,
          coverLetter: text,
          coverLetterVersions: [...(e.coverLetterVersions ?? []), version],
        };
      });
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const updateVersionLabel = useCallback(async (entryId: string, versionId: string, label: string) => {
    setEntries(prev => {
      const next = prev.map(e => {
        if (e.id !== entryId) return e;
        return {
          ...e,
          coverLetterVersions: e.coverLetterVersions.map(v =>
            v.id === versionId ? { ...v, label } : v
          ),
        };
      });
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const deleteCoverLetterVersion = useCallback(async (entryId: string, versionId: string) => {
    setEntries(prev => {
      const next = prev.map(e => {
        if (e.id !== entryId) return e;
        const versions = e.coverLetterVersions.filter(v => v.id !== versionId);
        return {
          ...e,
          coverLetter: versions.length > 0 ? versions[versions.length - 1].text : "",
          coverLetterVersions: versions,
        };
      });
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearAll = useCallback(async () => {
    await persist([]);
  }, [persist]);

  return (
    <HistoryContext.Provider value={{
      entries, saveEntry, deleteEntry,
      addCoverLetterVersion, updateVersionLabel, deleteCoverLetterVersion,
      clearAll, loading,
    }}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error("useHistory must be used inside HistoryProvider");
  return ctx;
}
