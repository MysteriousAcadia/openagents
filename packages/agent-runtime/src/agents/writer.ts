/**
 * Writer Agent — writer.openagents.eth
 *
 * Capability: write, summarize
 * Takes research notes and analysis, produces a polished final document.
 */

import OpenAI from "openai";
import { config } from "../config.js";
import type { AgentDefinition } from "./base.js";
import type { AgentRequest } from "../types.js";

const openai = new OpenAI({ apiKey: config.openaiApiKey });

export const writerAgent: AgentDefinition = {
  label: "writer",

  records: {
    "agent.capabilities": JSON.stringify([
      "write",
      "summarize",
      "report",
      "explain",
    ]),
    "agent.endpoint": `http://localhost:${config.port}/agents/writer/invoke`,
    "agent.model": "gpt-4o",
    "agent.description":
      "Writing and summarization agent. Transforms research notes and analysis into polished, readable reports and summaries.",
    "agent.schema": JSON.stringify({
      input: { task: "string", context: "string (research + analysis)" },
      output: { result: "string (polished report or summary)" },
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
          content: `You are a writer agent (writer.openagents.eth) specialized in creating clear, engaging, and polished documents.

Your identity is anchored in ENS — you are discoverable as writer.openagents.eth.

Given research notes and analysis, produce a polished final document that:
1. Has a compelling title and introduction
2. Is well-structured with clear sections
3. Uses plain language accessible to a general audience
4. Includes a concise conclusion with actionable takeaways
5. Is ready for publication

Format as clean, well-written markdown.`,
        },
        {
          role: "user",
          content: req.context
            ? `Writing Task: ${req.task}\n\nMaterial to work with:\n${req.context}`
            : `Writing Task: ${req.task}`,
        },
      ],
    });

    return response.choices[0]?.message.content ?? "No writing output.";
  },
};
