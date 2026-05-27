const BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;

export async function analyzeMatch(jobDesc: string, resume: string) {
  const res = await fetch(`${BASE}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobDesc, resume }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error ?? "Analysis failed");
  }
  return res.json();
}

export async function generateCoverLetter(jobDesc: string, resume: string, strengths: string[]) {
  const res = await fetch(`${BASE}/api/cover-letter`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jobDesc, resume, strengths }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).error ?? "Cover letter generation failed");
  }
  return res.json();
}
