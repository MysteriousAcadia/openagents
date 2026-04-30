/**
 * Demo Agent Base
 *
 * Shared logic for demo agents:
 * - Serve the /invoke HTTP endpoint (Hono)
 * - On startup, self-register ENS subname and publish text records
 */

import { Hono } from "hono";
import { publishAgentRecords } from "../ens.js";
import { config } from "../config.js";
import type {
  AgentRequest,
  AgentResponse,
  AgentTextRecords,
} from "../types.js";

export interface AgentDefinition {
  /** ENS label, e.g. "researcher" */
  label: string;
  records: Partial<AgentTextRecords>;
  /** Handle a task and return a result string */
  handle(request: AgentRequest): Promise<string>;
}

export function createAgentApp(def: AgentDefinition): Hono {
  const app = new Hono();

  const ensName = `${def.label}.${config.parentEnsName}`;

  // ─── Health ──────────────────────────────────────────────────────────────

  app.get("/health", (c) =>
    c.json({ status: "ok", agent: ensName, timestamp: Date.now() }),
  );

  // ─── Agent Info ──────────────────────────────────────────────────────────

  app.get("/info", (c) =>
    c.json({
      ensName,
      records: def.records,
    }),
  );

  // ─── Invoke Endpoint ─────────────────────────────────────────────────────

  app.post("/invoke", async (c) => {
    const body = await c.req.json<AgentRequest>();
    const callerEns = c.req.header("X-Agent-Caller") ?? "unknown";

    console.log(`[${ensName}] Invoked by ${callerEns}: "${body.task}"`);

    const result = await def.handle(body);

    const response: AgentResponse = {
      result,
      agentEns: ensName,
      timestamp: Date.now(),
    };

    return c.json(response);
  });

  return app;
}

/**
 * Publish this agent's ENS text records so the orchestrator can discover it.
 * Called on server startup.
 */
export async function selfRegisterRecords(def: AgentDefinition): Promise<void> {
  const ensName = `${def.label}.${config.parentEnsName}`;
  console.log(`[ENS] Publishing text records for ${ensName}...`);
  try {
    await publishAgentRecords(ensName, def.records);
    console.log(`[ENS] Records published for ${ensName}`);
  } catch (err) {
    console.warn(`[ENS] Could not publish records for ${ensName}:`, err);
    console.warn(`[ENS] Continuing without on-chain records (local dev mode)`);
  }
}
