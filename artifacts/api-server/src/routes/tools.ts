import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({
  baseURL: process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] ?? "dummy",
});

router.post("/linkedin", async (req, res) => {
  const { jobDesc, resume, strengths, missingKeywords } = req.body as {
    jobDesc?: string; resume?: string; strengths?: string[]; missingKeywords?: string[];
  };
  if (!jobDesc?.trim() || !resume?.trim()) {
    res.status(400).json({ error: "jobDesc and resume are required" }); return;
  }
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are a LinkedIn optimization expert. Given a target job description and resume, generate a compelling LinkedIn profile. Return ONLY valid JSON, no markdown:
{
  "tagline": "<one punchy sentence that captures their value prop for this role>",
  "headline": "<120 char max LinkedIn headline — role + value + niche, no generic buzzwords>",
  "about": "<3 short paragraphs: who you are professionally, what you've achieved (with numbers from resume), what you're seeking. 1st person, no fluff, no 'passionate', max 300 words>",
  "skills": ["skill1", "skill2", ..., "skill15"]
}
Keywords to incorporate naturally: ${(missingKeywords ?? []).slice(0, 8).join(", ")}`,
      messages: [{ role: "user", content: `TARGET JOB:\n${jobDesc.slice(0, 2000)}\n\nRESUME:\n${resume.slice(0, 3000)}\n\nOptimize my LinkedIn. Return JSON only.` }],
    });
    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try { parsed = JSON.parse(text.replace(/```json|```/g, "").trim()); }
    catch { res.status(500).json({ error: "Failed to parse response." }); return; }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "LinkedIn optimize error");
    res.status(500).json({ error: "LinkedIn optimization failed." });
  }
});

router.post("/email-followup", async (req, res) => {
  const { stage, jobDesc, resume, salaryMin, salaryMax } = req.body as {
    stage?: string; jobDesc?: string; resume?: string; salaryMin?: number; salaryMax?: number;
  };
  if (!stage || !jobDesc?.trim() || !resume?.trim()) {
    res.status(400).json({ error: "stage, jobDesc, and resume are required" }); return;
  }

  const stageInstructions: Record<string, string> = {
    after_apply: "Write a professional follow-up email to send 1-2 weeks after applying with no response. Friendly, confident, not desperate. Reaffirm interest and value.",
    after_phone: "Write a thank-you email to send within 24 hours after a phone screen. Reference something discussed. Express enthusiasm. Keep it short (3-4 sentences).",
    after_interview: "Write a thank-you email to send within 24 hours after an in-person or video interview. Reference a specific topic discussed. Reinforce fit. 2 short paragraphs max.",
    negotiate: `Write a professional salary negotiation email. The role's market range is $${salaryMin?.toLocaleString()} – $${salaryMax?.toLocaleString()}. Be confident, data-driven, and collaborative — not aggressive. Keep the tone warm.`,
  };

  const instruction = stageInstructions[stage] ?? stageInstructions.after_apply;

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are an expert career coach writing professional job search emails. ${instruction}

Generate exactly 3 versions of this email with different tones/approaches. Return ONLY valid JSON, no markdown:
{
  "emails": ["<email version 1 — full email text including subject line>", "<version 2>", "<version 3>"]
}

Each email must include a subject line at the top (e.g. "Subject: Following up on [Role] Application"), then the body.
No placeholders like [Your Name] — write as if it's ready to send.`,
      messages: [{ role: "user", content: `JOB:\n${jobDesc.slice(0, 1500)}\n\nCANDIDATE BACKGROUND (from resume):\n${resume.slice(0, 2000)}\n\nWrite 3 email versions. Return JSON only.` }],
    });
    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try { parsed = JSON.parse(text.replace(/```json|```/g, "").trim()); }
    catch { res.status(500).json({ error: "Failed to parse emails." }); return; }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Email followup error");
    res.status(500).json({ error: "Email generation failed." });
  }
});

export default router;
