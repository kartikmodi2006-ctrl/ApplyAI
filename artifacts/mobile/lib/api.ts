const BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export async function analyzeMatch(jobDesc: string, resume: string) {
  const res = await fetch(`${BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobDesc, resume }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Analysis failed");
  return res.json();
}

export async function generateCoverLetter(jobDesc: string, resume: string, strengths: string[]) {
  const res = await fetch(`${BASE}/api/cover-letter`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobDesc, resume, strengths }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Cover letter failed");
  return res.json();
}

export async function rewriteBullets(bullets: string, jobDesc: string, missingKeywords: string[]) {
  const res = await fetch(`${BASE}/api/rewrite-bullets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bullets, jobDesc, missingKeywords }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Rewrite failed");
  return res.json();
}

export async function getInterviewPrep(jobDesc: string, resume: string, strengths: string[], gaps: string[]) {
  const res = await fetch(`${BASE}/api/interview-prep`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobDesc, resume, strengths, gaps }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Interview prep failed");
  return res.json();
}

export async function optimizeLinkedIn(jobDesc: string, resume: string, strengths: string[], missingKeywords: string[]) {
  const res = await fetch(`${BASE}/api/linkedin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobDesc, resume, strengths, missingKeywords }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "LinkedIn optimization failed");
  return res.json();
}

export async function benchmarkSalary(
  title: string,
  yearsExp: number,
  location: string,
  industry?: string,
  currentSalary?: number
) {
  const res = await fetch(`${BASE}/api/salary-benchmark`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, yearsExp, location, industry, currentSalary }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Salary benchmarking failed");
  return res.json();
}

export async function scoreResume(resume: string) {
  const res = await fetch(`${BASE}/api/resume-score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resume }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Resume scoring failed");
  return res.json();
}

export async function generateFollowUpEmail(
  stage: string,
  jobDesc: string,
  resume: string,
  salaryMin?: number,
  salaryMax?: number
) {
  const res = await fetch(`${BASE}/api/email-followup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stage, jobDesc, resume, salaryMin, salaryMax }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Email generation failed");
  return res.json();
}
