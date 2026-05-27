import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnalysisResult } from "./AnalysisContext";

const STORAGE_KEY = "@applyai_history";
const MAX_HISTORY = 20;

export interface HistoryEntry {
  id: string;
  jobTitle: string;
  jobDesc: string;
  resume: string;
  analysis: AnalysisResult;
  coverLetter: string;
  createdAt: number;
}

interface HistoryContextValue {
  entries: HistoryEntry[];
  saveEntry: (entry: Omit<HistoryEntry, "id" | "createdAt">) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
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
        if (raw) setEntries(JSON.parse(raw));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persist = useCallback(async (next: HistoryEntry[]) => {
    setEntries(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const saveEntry = useCallback(async (entry: Omit<HistoryEntry, "id" | "createdAt">) => {
    const newEntry: HistoryEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      createdAt: Date.now(),
    };
    setEntries(prev => {
      const next = [newEntry, ...prev].slice(0, MAX_HISTORY);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    setEntries(prev => {
      const next = prev.filter(e => e.id !== id);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearAll = useCallback(async () => {
    await persist([]);
  }, [persist]);

  return (
    <HistoryContext.Provider value={{ entries, saveEntry, deleteEntry, clearAll, loading }}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error("useHistory must be used inside HistoryProvider");
  return ctx;
}
