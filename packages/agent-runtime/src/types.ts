/** Text record keys published by every agent under their ENS subname */
export interface AgentTextRecords {
  /** JSON array of capability strings: ["web-search","summarize"] */
  "agent.capabilities": string;
  /** HTTP endpoint URL for this agent */
  "agent.endpoint": string;
  /** Model identifier, e.g. "gpt-4o" */
  "agent.model": string;
  /** Human-readable description */
  "agent.description": string;
  /** JSON Schema of {input, output} */
  "agent.schema": string;
  /** Semver string */
  "agent.version": string;
  /** "active" | "inactive" */
  "agent.status": string;
}

export type AgentCapability =
  | "web-search"
  | "summarize"
  | "research"
  | "analyze"
  | "write"
  | "code"
  | string;

/** Fully resolved agent descriptor used by the orchestrator */
export interface ResolvedAgent {
  /** Full ENS name, e.g. researcher.openagents.eth */
  ensName: string;
  /** Resolved Ethereum address */
  address: `0x${string}`;
  /** Parsed capability list */
  capabilities: AgentCapability[];
  /** HTTP endpoint resolved from ENS text record */
  endpoint: string;
  model: string;
  description: string;
  version: string;
  status: string;
}

/** Request body sent to any agent endpoint */
export interface AgentRequest {
  task: string;
  context?: string;
  callerEns?: string;
}

/** Response body from any agent endpoint */
export interface AgentResponse {
  result: string;
  agentEns: string;
  timestamp: number;
}

/** Step in an orchestrated task plan */
export interface ExecutionStep {
  agentEns: string;
  capability: AgentCapability;
  inputKey: string;
  outputKey: string;
  instruction: string;
}

export interface OrchestratorRequest {
  task: string;
}

export interface OrchestratorResponse {
  result: string;
  steps: Array<{
    agentEns: string;
    instruction: string;
    output: string;
  }>;
  agentsUsed: string[];
  resolutionLog: Array<{
    ensName: string;
    resolvedAddress: string;
    endpoint: string;
    timestamp: number;
  }>;
}
