import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({
  baseURL: process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"] ?? "dummy",
});

router.post("/salary-benchmark", async (req, res) => {
  const { title, yearsExp, location, industry, currentSalary } = req.body as {
    title?: string;
    yearsExp?: number;
    location?: string;
    industry?: string;
    currentSalary?: number;
  };

  if (!title?.trim() || yearsExp === undefined || !location?.trim()) {
    res.status(400).json({ error: "title, yearsExp, and location are required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: `You are a compensation expert with deep knowledge of US salary data across industries, company sizes, and locations. Provide realistic, data-driven salary benchmarks based on current market conditions (2024-2025).

Return ONLY valid JSON, no markdown:
{
  "title": "<normalized job title>",
  "location": "<normalized location>",
  "seniority": "<inferred seniority: Entry, Mid, Senior, Staff, Principal, Director, VP>",
  "percentiles": {
    "p25": <integer annual base USD>,
    "p50": <integer annual base USD — market median>,
    "p75": <integer annual base USD>,
    "p90": <integer annual base USD>
  },
  "totalComp": {
    "base": <p50 base integer>,
    "bonusPct": <typical annual bonus as percent of base, integer 0-30>,
    "equityAnnual": <typical annual equity value in USD at p50, or 0 if uncommon>,
    "signingBonus": <typical signing bonus at p50, or 0 if uncommon>
  },
  "marketPosition": ${currentSalary ? `"<underpaid|fair|competitive|above_market> — explain relative to p50>"` : `"<null>"`},
  "locationMultiplier": <float — 1.0 = US average, 1.3 = SF/NYC, 0.8 = mid-tier city>,
  "topPayingCompanies": ["<company1>", "<company2>", "<company3>", "<company4>", "<company5>"],
  "higherPayingTitles": [
    { "title": "<adjacent title that pays more>", "avgBase": <integer>, "reason": "<why it pays more>" }
  ],
  "keyPayFactors": [
    { "factor": "<factor name>", "impact": "<low|medium|high>", "tip": "<actionable tip to increase pay>" }
  ],
  "negotiationTips": ["<specific tip 1>", "<specific tip 2>", "<specific tip 3>"],
  "demandTrend": "<growing|stable|declining>",
  "demandNote": "<1 sentence on job market demand for this role>"
}

Be specific to the location, industry, and experience level. For tech roles in SF/NYC, values will be significantly higher. For non-tech or mid-tier cities, adjust accordingly. All values in USD annual.`,
      messages: [{
        role: "user",
        content: `Role: ${title}
Years of experience: ${yearsExp}
Location: ${location}
Industry: ${industry ?? "General / Not specified"}
Current salary: ${currentSalary ? `$${currentSalary.toLocaleString()}` : "Not provided"}

Provide accurate 2024-2025 salary benchmarks. Return JSON only.`,
      }],
    });

    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";
    let parsed: unknown;
    try {
      parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch {
      res.status(500).json({ error: "Failed to parse benchmark data. Please try again." });
      return;
    }
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Salary benchmark error");
    res.status(500).json({ error: "Salary benchmarking failed. Please try again." });
  }
});

export default router;
