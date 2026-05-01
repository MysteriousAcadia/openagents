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
