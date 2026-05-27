import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({
  baseURL: process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] ?? "dummy",
});

router.post("/analyze", async (req, res) => {
  const { jobDesc, resume } = req.body as { jobDesc?: string; resume?: string };
  if (!jobDesc?.trim() || !resume?.trim()) {
    res.status(400).json({ error: "jobDesc and resume are required" });
    return;
  }
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are an expert ATS and career coach. Analyze the job description and resume, then return ONLY valid JSON with no extra text, no markdown, no backticks:
{
  "matchScore": <0-100 integer>,
  "matchGrade": "<letter grade: A+, A, B+, B, C+, C, D>",
  "atsScore": <0-100 integer>,
  "strengthScore": <0-100 integer>,
  "verdict": "<one strong sentence on overall fit>",
  "missingKeywords": ["keyword1", "keyword2"],
  "presentKeywords": ["keyword1", "keyword2"],
  "topStrengths": ["strength1", "strength2", "strength3"],
  "criticalGaps": ["gap1", "gap2", "gap3"],
  "quickWins": ["action1", "action2", "action3"],
  "rewrittenSummary": "<improved 2-sentence professional summary tailored to this job>",
  "salaryMin": <integer USD annual, e.g. 90000>,
  "salaryMax": <integer USD annual, e.g. 130000>,
  "seniority": "<e.g. Entry-level, Mid-level, Senior, Staff, Director>"
}`,
      messages: [{ role: "user", content: `JOB DESCRIPTION:\n${jobDesc}\n\nMY RESUME:\n${resume}\n\nAnalyze and return JSON only.` }],
    });
    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try { parsed = JSON.parse(text.replace(/```json|```/g, "").trim()); }
    catch { res.status(500).json({ error: "Failed to parse analysis. Please try again." }); return; }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Anthropic API error");
    res.status(500).json({ error: "Analysis failed. Please try again." });
  }
});

router.post("/cover-letter", async (req, res) => {
  const { jobDesc, resume, strengths } = req.body as { jobDesc?: string; resume?: string; strengths?: string[] };
  if (!jobDesc?.trim() || !resume?.trim()) {
    res.status(400).json({ error: "jobDesc and resume are required" });
    return;
  }
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: "You are an expert career coach. Write a compelling, personalized cover letter. Be specific, confident, and concise. 3 short paragraphs max. No generic fluff. Return only the cover letter text.",
      messages: [{ role: "user", content: `Write a cover letter.\n\nJOB:\n${jobDesc}\n\nRESUME:\n${resume}\n\nKey strengths: ${(strengths ?? []).join(", ")}` }],
    });
    const block = message.content[0];
    res.json({ coverLetter: block.type === "text" ? block.text : "" });
  } catch (err) {
    req.log.error({ err }, "Cover letter error");
    res.status(500).json({ error: "Cover letter generation failed." });
  }
});

router.post("/rewrite-bullets", async (req, res) => {
  const { bullets, jobDesc, missingKeywords } = req.body as {
    bullets?: string;
    jobDesc?: string;
    missingKeywords?: string[];
  };
  if (!bullets?.trim() || !jobDesc?.trim()) {
    res.status(400).json({ error: "bullets and jobDesc are required" });
    return;
  }
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are an expert resume writer. Given resume bullets and a job description, rewrite each bullet 3 ways to maximize ATS match and impact. Naturally incorporate these missing keywords where appropriate: ${(missingKeywords ?? []).slice(0, 10).join(", ")}.

Return ONLY valid JSON, no markdown:
{
  "results": [
    {
      "original": "<original bullet text>",
      "rewrites": ["<rewrite 1>", "<rewrite 2>", "<rewrite 3>"]
    }
  ]
}

Rules:
- Keep quantified results (numbers, percentages, $amounts)
- Start each bullet with a strong action verb
- Each rewrite should have a different angle (impact-focused, metric-focused, skill-focused)
- Keep bullets concise (1-2 lines max)`,
      messages: [{
        role: "user",
        content: `JOB DESCRIPTION:\n${jobDesc.slice(0, 2000)}\n\nRESUME BULLETS TO REWRITE:\n${bullets}\n\nReturn JSON only.`,
      }],
    });
    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try { parsed = JSON.parse(text.replace(/```json|```/g, "").trim()); }
    catch { res.status(500).json({ error: "Failed to parse rewrites. Please try again." }); return; }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Rewrite bullets error");
    res.status(500).json({ error: "Rewrite failed. Please try again." });
  }
});

router.post("/interview-prep", async (req, res) => {
  const { jobDesc, resume, strengths, gaps } = req.body as {
    jobDesc?: string;
    resume?: string;
    strengths?: string[];
    gaps?: string[];
  };
  if (!jobDesc?.trim() || !resume?.trim()) {
    res.status(400).json({ error: "jobDesc and resume are required" });
    return;
  }
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are an expert interview coach. Generate 10 interview questions tailored to the specific job AND the candidate's background. Mix categories. For each, give a personalized suggested answer framework based on the resume.

Return ONLY valid JSON, no markdown:
{
  "questions": [
    {
      "category": "<Behavioral|Technical|Situational|Cultural>",
      "question": "<the interview question>",
      "suggestedAnswer": "<2-4 sentence answer framework referencing the candidate's actual experience, specific to their background>"
    }
  ]
}

Distribute 3-4 Behavioral, 2-3 Technical, 2 Situational, 1-2 Cultural questions.
Candidate strengths to leverage: ${(strengths ?? []).join(", ")}
Candidate gaps to address: ${(gaps ?? []).join(", ")}`,
      messages: [{
        role: "user",
        content: `JOB DESCRIPTION:\n${jobDesc.slice(0, 2000)}\n\nCANDIDATE RESUME:\n${resume.slice(0, 3000)}\n\nGenerate 10 tailored interview questions. Return JSON only.`,
      }],
    });
    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try { parsed = JSON.parse(text.replace(/```json|```/g, "").trim()); }
    catch { res.status(500).json({ error: "Failed to parse questions. Please try again." }); return; }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Interview prep error");
    res.status(500).json({ error: "Interview prep failed. Please try again." });
  }
});

export default router;
