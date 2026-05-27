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
      system: `You are an expert ATS (Applicant Tracking System) and career coach. Analyze job descriptions and resumes, then return ONLY a valid JSON object with zero extra text, no markdown, no backticks. The JSON must follow this exact structure:
{
  "matchScore": <0-100 integer>,
  "atsScore": <0-100 integer>,
  "strengthScore": <0-100 integer>,
  "verdict": "<one strong sentence on overall fit>",
  "missingKeywords": ["keyword1", "keyword2"],
  "presentKeywords": ["keyword1", "keyword2"],
  "topStrengths": ["strength1", "strength2", "strength3"],
  "criticalGaps": ["gap1", "gap2", "gap3"],
  "quickWins": ["action1", "action2", "action3"],
  "rewrittenSummary": "<an improved 2-sentence professional summary tailored to this job>"
}`,
      messages: [
        {
          role: "user",
          content: `JOB DESCRIPTION:\n${jobDesc}\n\nMY RESUME:\n${resume}\n\nAnalyze and return JSON only.`,
        },
      ],
    });

    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";

    let parsed: unknown;
    try {
      parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch {
      req.log.error({ text }, "Failed to parse AI response");
      res.status(500).json({ error: "Failed to parse analysis. Please try again." });
      return;
    }

    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Anthropic API error");
    res.status(500).json({ error: "Analysis failed. Please try again." });
  }
});

router.post("/cover-letter", async (req, res) => {
  const { jobDesc, resume, strengths } = req.body as {
    jobDesc?: string;
    resume?: string;
    strengths?: string[];
  };

  if (!jobDesc?.trim() || !resume?.trim()) {
    res.status(400).json({ error: "jobDesc and resume are required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system:
        "You are an expert career coach. Write a compelling, personalized cover letter. Be specific, confident, and concise. 3 short paragraphs max. No generic fluff. Return only the cover letter text, no subject line or signature.",
      messages: [
        {
          role: "user",
          content: `Write a cover letter for this role.\n\nJOB:\n${jobDesc}\n\nRESUME:\n${resume}\n\nKey strengths to highlight: ${(strengths ?? []).join(", ")}`,
        },
      ],
    });

    const block = message.content[0];
    const coverLetter = block.type === "text" ? block.text : "";

    res.json({ coverLetter });
  } catch (err) {
    req.log.error({ err }, "Cover letter generation error");
    res.status(500).json({ error: "Cover letter generation failed. Please try again." });
  }
});

export default router;
