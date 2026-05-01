import type { OrchestratorRequest, OrchestratorResponse } from "./types";

const ORCHESTRATOR_URL =
  process.env["NEXT_PUBLIC_ORCHESTRATOR_URL"] ?? "http://localhost:3001";

export async function submitTask(task: string): Promise<OrchestratorResponse> {
  const res = await fetch(`${ORCHESTRATOR_URL}/orchestrate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task } satisfies OrchestratorRequest),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Orchestrator error ${res.status}: ${err}`);
  }

  return res.json() as Promise<OrchestratorResponse>;
}

export async function fetchRuntimeAgents() {
  const res = await fetch(`${ORCHESTRATOR_URL}/agents`);
  if (!res.ok) throw new Error("Failed to fetch agents from runtime");
  const data = (await res.json()) as { agents: unknown[] };
  return data.agents;
}
