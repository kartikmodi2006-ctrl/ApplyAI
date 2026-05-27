import React, { createContext, useContext, useState } from "react";

export interface AnalysisResult {
  matchScore: number;
  matchGrade: string;
  atsScore: number;
  strengthScore: number;
  verdict: string;
  missingKeywords: string[];
  presentKeywords: string[];
  topStrengths: string[];
  criticalGaps: string[];
  quickWins: string[];
  rewrittenSummary: string;
  salaryMin?: number;
  salaryMax?: number;
  seniority?: string;
}

interface AnalysisContextValue {
  jobDesc: string;
  setJobDesc: (v: string) => void;
  resume: string;
  setResume: (v: string) => void;
  analysis: AnalysisResult | null;
  setAnalysis: (v: AnalysisResult | null) => void;
  coverLetter: string;
  setCoverLetter: (v: string) => void;
  reset: () => void;
}

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

export function AnalysisProvider({ children }: { children: React.ReactNode }) {
  const [jobDesc, setJobDesc] = useState("");
  const [resume, setResume] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [coverLetter, setCoverLetter] = useState("");

  function reset() {
    setAnalysis(null);
    setCoverLetter("");
    setJobDesc("");
    setResume("");
  }

  return (
    <AnalysisContext.Provider
      value={{ jobDesc, setJobDesc, resume, setResume, analysis, setAnalysis, coverLetter, setCoverLetter, reset }}
    >
      {children}
    </AnalysisContext.Provider>
  );
}

export function useAnalysis() {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error("useAnalysis must be used inside AnalysisProvider");
  return ctx;
}
