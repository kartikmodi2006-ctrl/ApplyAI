import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({
  baseURL: process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] ?? "dummy",
});

router.post("/resume-score", async (req, res) => {
  const { resume } = req.body as { resume?: string };
  if (!resume?.trim() || resume.trim().length < 50) {
    res.status(400).json({ error: "Resume text is required (min 50 characters)" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are a professional resume coach and ATS expert. Analyze this resume objectively without a job description — evaluate its general quality, ATS-friendliness, clarity, impact, and structure.

Return ONLY valid JSON, no markdown:
{
  "overallScore": <0-100 integer>,
  "grade": "<letter grade: A+, A, A-, B+, B, B-, C+, C, D>",
  "verdict": "<1-2 sentences: honest assessment of current resume quality>",
  "atsScore": <0-100>,
  "impactScore": <0-100 — quantified achievements, action verbs, results focus>,
  "clarityScore": <0-100 — readability, formatting, structure>,
  "lengthScore": <0-100 — appropriate length for experience level, density>,
  "wordCount": <integer word count>,
  "sections": [
    { "name": "<section name, e.g. Summary, Experience, Skills, Education>", "score": <0-100>, "feedback": "<1 sentence specific feedback>" }
  ],
  "topFixes": [
    { "priority": "<critical|high|medium>", "fix": "<specific, actionable fix>", "why": "<why this matters for hiring — 1 sentence>" }
  ],
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "actionVerbsFound": ["<strong action verb found in resume>"],
  "weakPhrasesFound": ["<weak or cliché phrase found, e.g. 'responsible for', 'team player', 'detail-oriented'>"]
}

Scoring guide:
- atsScore: Check for: standard section headings, no tables/columns, no graphics, contact info present, skills section, clean formatting
- impactScore: Check for: numbers/percentages/$amounts, results-oriented bullets, strong action verbs, specific achievements vs. duties
- clarityScore: Check for: consistent formatting, appropriate white space, bullet points, readable font assumptions, no walls of text
- lengthScore: Penalize both too short (<300 words for experienced candidates) and too long (>800 words for non-executives)

For topFixes: provide exactly 5 fixes, ordered by impact. At least 2 must be critical or high priority. Be specific and actionable — reference actual content from the resume.`,
      messages: [{
        role: "user",
        content: `RESUME TO SCORE:\n\n${resume.slice(0, 6000)}\n\nScore this resume objectively. Return JSON only.`,
      }],
    });

    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch {
      res.status(500).json({ error: "Failed to parse score. Please try again." });
      return;
    }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Resume score error");
    res.status(500).json({ error: "Resume scoring failed. Please try again." });
  }
});

export default router;
