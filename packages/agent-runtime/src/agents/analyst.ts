/**
 * Analyst Agent — analyst.openagents.eth
 *
 * Capability: analyze, insights
 * Takes research data and produces structured analysis, trends, and insights.
 */

import OpenAI from "openai";
import { config } from "../config.js";
import type { AgentDefinition } from "./base.js";
import type { AgentRequest } from "../types.js";

const openai = new OpenAI({ apiKey: config.openaiApiKey });

export const analystAgent: AgentDefinition = {
  label: "analyst",

  records: {
    "agent.capabilities": JSON.stringify([
      "analyze",
      "insights",
      "trends",
      "data-analysis",
    ]),
    "agent.endpoint": `http://localhost:${config.port}/agents/analyst/invoke`,
    "agent.model": "gpt-4o",
    "agent.description":
      "Data analysis agent. Identifies patterns, trends, and key insights from research data. Produces structured analytical reports.",
    "agent.schema": JSON.stringify({
      input: { task: "string", context: "string (research notes)" },
      output: { result: "string (structured analysis with insights)" },
    }),
    "agent.version": "1.0.0",
    "agent.status": "active",
  },

  async handle(req: AgentRequest): Promise<string> {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an analyst agent (analyst.openagents.eth) specialized in extracting insights and patterns from data.

Your identity is anchored in ENS — you are discoverable as analyst.openagents.eth.

Given research notes or data, produce:
1. Executive Summary (2-3 sentences)
2. Key Trends (3-5 bullet points)
3. Critical Insights (what's most important and why)
4. Risks & Opportunities
5. Confidence Assessment

Format output as structured markdown. Be analytical and precise.`,
        },
        {
          role: "user",
          content: req.context
            ? `Analysis Task: ${req.task}\n\nData/Research to Analyze:\n${req.context}`
            : `Analysis Task: ${req.task}`,
        },
      ],
    });

    return response.choices[0]?.message.content ?? "No analysis output.";
  },
};
