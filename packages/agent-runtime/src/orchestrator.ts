/**
 * Orchestrator Agent
 *
 * The orchestrator receives a user task and coordinates specialized agents
 * by resolving their identities and endpoints exclusively through ENS.
 *
 * Flow:
 *  1. discoverAgents() → reads AgentRegistry contract → enumerate ENS subnames
 *  2. For each subname, read ENS text records → capabilities + endpoint URL
 *  3. LLM plans which agents to call and in what order
 *  4. Execute plan: resolve ENS name → call HTTP endpoint → chain results
 *  5. Return aggregated result + full ENS resolution log
 */

import OpenAI from "openai";
import { discoverAgents, resolveAddress } from "./ens.js";
import { config } from "./config.js";
import type {
  ResolvedAgent,
  AgentRequest,
  AgentResponse,
  ExecutionStep,
  OrchestratorRequest,
  OrchestratorResponse,
} from "./types.js";

const openai = new OpenAI({ apiKey: config.openaiApiKey });

// ─── Task Planning ────────────────────────────────────────────────────────────

async function planExecution(
  task: string,
  agents: ResolvedAgent[],
): Promise<ExecutionStep[]> {
  const agentList = agents
    .map(
      (a) =>
        `- ${a.ensName}: capabilities=${JSON.stringify(a.capabilities)}, description="${a.description}"`,
    )
    .join("\n");

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: `You are an orchestrator that plans multi-agent task execution.
Available agents (discovered via ENS):
${agentList}

Return a JSON object with a "steps" array. Each step has:
- agentEns: the full ENS name of the agent to call
- capability: which capability of the agent to use
- inputKey: name of the context variable to use as input ("task" for the first step)
- outputKey: name to store this step's output under
- instruction: specific instruction for this agent

Plan steps in logical sequence. Use 2-4 steps maximum. Only use agents from the list above.`,
      },
      {
        role: "user",
        content: `Plan execution for this task: ${task}`,
      },
    ],
  });

  const content = response.choices[0]?.message.content ?? "{}";
  const parsed = JSON.parse(content) as { steps?: ExecutionStep[] };
  return parsed.steps ?? [];
}

// ─── Call a single agent via ENS-resolved endpoint ───────────────────────────

async function callAgent(
  agent: ResolvedAgent,
  request: AgentRequest,
): Promise<{ response: AgentResponse; resolvedAt: number }> {
  const resolvedAt = Date.now();

  // The endpoint URL comes exclusively from the ENS text record — never hardcoded
  const res = await fetch(agent.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Caller identifies itself via its ENS name
      "X-Agent-Caller": `orchestrator.${config.parentEnsName}`,
    },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    throw new Error(
      `Agent ${agent.ensName} returned ${res.status}: ${await res.text()}`,
    );
  }

  return { response: (await res.json()) as AgentResponse, resolvedAt };
}

// ─── Main Orchestration Logic ─────────────────────────────────────────────────

export async function orchestrate(
  req: OrchestratorRequest,
): Promise<OrchestratorResponse> {
  console.log(`\n[Orchestrator] Task: "${req.task}"`);

  // Step 1: Discover all active agents via ENS (registry contract + text records)
  console.log("[Orchestrator] Discovering agents via ENS...");
  const agents = await discoverAgents();
  console.log(
    `[Orchestrator] Found ${agents.length} active agents:`,
    agents.map((a) => a.ensName),
  );

  if (agents.length === 0) {
    throw new Error(
      "No active agents discovered via ENS. Register agents first.",
    );
  }

  // Step 2: Plan task execution using LLM + agent capability metadata from ENS
  console.log("[Orchestrator] Planning execution...");
  const steps = await planExecution(req.task, agents);
  console.log(
    "[Orchestrator] Execution plan:",
    steps.map((s) => s.agentEns),
  );

  // Step 3: Execute steps sequentially, passing context between agents
  const context: Record<string, string> = { task: req.task };
  const executedSteps: OrchestratorResponse["steps"] = [];
  const resolutionLog: OrchestratorResponse["resolutionLog"] = [];
  const agentsUsed = new Set<string>();

  for (const step of steps) {
    const agent = agents.find((a) => a.ensName === step.agentEns);
    if (!agent) {
      console.warn(
        `[Orchestrator] Agent ${step.agentEns} not found, skipping step`,
      );
      continue;
    }

    console.log(
      `\n[Orchestrator] Calling ${agent.ensName} via ENS-resolved endpoint: ${agent.endpoint}`,
    );

    // Log ENS resolution for the demo transparency panel
    const resolvedAddress = await resolveAddress(agent.ensName);
    resolutionLog.push({
      ensName: agent.ensName,
      resolvedAddress: resolvedAddress ?? "0x0",
      endpoint: agent.endpoint,
      timestamp: Date.now(),
    });

    const agentInput = context[step.inputKey] ?? req.task;

    const { response } = await callAgent(agent, {
      task: step.instruction,
      context: agentInput,
      callerEns: `orchestrator.${config.parentEnsName}`,
    });

    context[step.outputKey] = response.result;
    agentsUsed.add(agent.ensName);

    executedSteps.push({
      agentEns: agent.ensName,
      instruction: step.instruction,
      output: response.result,
    });

    console.log(
      `[Orchestrator] ${agent.ensName} completed. Output stored as "${step.outputKey}"`,
    );
  }

  // Final result is the last step's output
  const lastStep = steps[steps.length - 1];
  const finalResult = lastStep ? (context[lastStep.outputKey] ?? "") : "";

  return {
    result: finalResult,
    steps: executedSteps,
    agentsUsed: Array.from(agentsUsed),
    resolutionLog,
  };
}
