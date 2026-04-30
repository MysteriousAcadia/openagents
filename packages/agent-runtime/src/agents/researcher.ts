/**
 * Researcher Agent — researcher.openagents.eth
 *
 * Capability: web-search, research
 * Simulates research gathering (in production: integrate a search API / browser).
 * In the demo, uses GPT-4o with a research-focused system prompt.
 */

import OpenAI from "openai";
import { config } from "../config.js";
import type { AgentDefinition } from "./base.js";
import type { AgentRequest } from "../types.js";

const openai = new OpenAI({ apiKey: config.openaiApiKey });

export const researcherAgent: AgentDefinition = {
  label: "researcher",

  records: {
    "agent.capabilities": JSON.stringify([
      "web-search",
      "research",
      "data-gathering",
    ]),
    "agent.endpoint": `http://localhost:${config.port}/agents/researcher/invoke`,
    "agent.model": "gpt-4o",
    "agent.description":
      "Research and data gathering agent. Finds information, synthesizes sources, and produces structured research notes.",
    "agent.schema": JSON.stringify({
      input: { task: "string", context: "string?" },
      output: { result: "string (markdown research notes)" },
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
          content: `You are a research agent (researcher.openagents.eth) specialized in gathering and synthesizing information.

Your identity is anchored in ENS — you are discoverable as researcher.openagents.eth.

Given a research task, produce:
1. Key findings (bullet points)
2. Supporting context and details
3. Data points and evidence
4. Sources to investigate further

Format output as clear markdown. Be comprehensive but concise.`,
        },
        {
          role: "user",
          content: req.context
            ? `Task: ${req.task}\n\nContext: ${req.context}`
            : `Task: ${req.task}`,
        },
      ],
    });

    return response.choices[0]?.message.content ?? "No research output.";
  },
};
