/**
 * OpenAgents Server
 *
 * Single HTTP server exposing:
 *   POST /orchestrate          — submit a task (orchestrator routes via ENS)
 *   GET  /agents               — list all ENS-discovered agents
 *   POST /agents/:label/invoke — invoke a specific demo agent directly
 *   GET  /agents/:label/info   — agent info (ENS records)
 *   GET  /health               — server health
 *
 * On startup: demo agents publish their text records to ENS so the
 * orchestrator can discover them dynamically.
 */

import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { config } from "./config.js";
import { discoverAgents } from "./ens.js";
import { orchestrate } from "./orchestrator.js";
import { createAgentApp, selfRegisterRecords } from "./agents/base.js";
import { researcherAgent } from "./agents/researcher.js";
import { analystAgent } from "./agents/analyst.js";
import { writerAgent } from "./agents/writer.js";
import type { OrchestratorRequest } from "./types.js";

// ─── App ─────────────────────────────────────────────────────────────────────

const app = new Hono();

app.use("*", logger());
app.use("*", cors({ origin: "*", allowMethods: ["GET", "POST", "OPTIONS"] }));

// ─── Health ──────────────────────────────────────────────────────────────────

app.get("/health", (c) =>
  c.json({
    status: "ok",
    service: "openagents-runtime",
    parentEns: config.parentEnsName,
    timestamp: Date.now(),
  }),
);

// ─── Mount demo agent sub-apps ────────────────────────────────────────────────

const DEMO_AGENTS = [researcherAgent, analystAgent, writerAgent];

for (const agentDef of DEMO_AGENTS) {
  const agentApp = createAgentApp(agentDef);
  app.route(`/agents/${agentDef.label}`, agentApp);
}

// ─── ENS Agent Discovery ──────────────────────────────────────────────────────

app.get("/agents", async (c) => {
  try {
    const agents = await discoverAgents();
    return c.json({ agents, count: agents.length });
  } catch (err) {
    return c.json({ error: String(err) }, 500);
  }
});

// ─── Orchestrator ─────────────────────────────────────────────────────────────

app.post("/orchestrate", async (c) => {
  const body = await c.req.json<OrchestratorRequest>();

  if (
    !body.task ||
    typeof body.task !== "string" ||
    body.task.trim().length === 0
  ) {
    return c.json({ error: "task is required" }, 400);
  }

  // Sanitize input — trim to reasonable length
  const sanitizedTask = body.task.trim().slice(0, 2000);

  try {
    const result = await orchestrate({ task: sanitizedTask });
    return c.json(result);
  } catch (err) {
    console.error("[Orchestrator] Error:", err);
    return c.json({ error: String(err) }, 500);
  }
});

// ─── Startup ──────────────────────────────────────────────────────────────────

async function startupPublishRecords(): Promise<void> {
  console.log("\n[Startup] Publishing agent ENS text records...");
  // Publish records for all demo agents so orchestrator can discover them
  for (const agentDef of DEMO_AGENTS) {
    await selfRegisterRecords(agentDef);
  }
  console.log("[Startup] All agent records published.\n");
}

// Start server
startupPublishRecords().catch((err) => {
  console.warn("[Startup] ENS record publishing failed (non-fatal):", err);
});

serve(
  {
    fetch: app.fetch,
    port: config.port,
  },
  (info) => {
    console.log(`\n╔══════════════════════════════════════╗`);
    console.log(`║  OpenAgents Runtime                  ║`);
    console.log(`║  http://localhost:${info.port}              ║`);
    console.log(`╚══════════════════════════════════════╝`);
    console.log(`  Parent ENS: ${config.parentEnsName}`);
    console.log(
      `  Agents:     ${DEMO_AGENTS.map((a) => `${a.label}.${config.parentEnsName}`).join(", ")}`,
    );
    console.log(`  Chain:      Sepolia (chainId 11155111)`);
    console.log("");
  },
);

export default app;
