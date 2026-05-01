"use client";

import { createPublicClient, http, namehash } from "viem";
import { sepolia } from "viem/chains";

const RPC_URL = process.env["NEXT_PUBLIC_RPC_URL"] ?? "";
const RESOLVER_ADDRESS =
  "0x8FADE66B79cC9f707aB26799354482EB93a5B7dD" as `0x${string}`;
const AGENT_REGISTRY_ADDRESS = (process.env[
  "NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS"
] ?? "0x0") as `0x${string}`;
const PARENT_ENS_NAME =
  process.env["NEXT_PUBLIC_PARENT_ENS_NAME"] ?? "openagents.eth";

export const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(RPC_URL),
});

const PUBLIC_RESOLVER_ABI = [
  {
    name: "text",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
    ],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "addr",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

const AGENT_REGISTRY_ABI = [
  {
    name: "getActiveAgentNames",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "names", type: "string[]" }],
  },
  {
    name: "agentCount",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "getAgent",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "label", type: "string" }],
    outputs: [
      { name: "owner", type: "address" },
      { name: "ensName", type: "string" },
      { name: "registeredAt", type: "uint256" },
      { name: "active", type: "bool" },
    ],
  },
] as const;

export interface AgentInfo {
  ensName: string;
  address: string;
  capabilities: string[];
  endpoint: string;
  model: string;
  description: string;
  version: string;
  status: string;
  registeredAt?: number;
}

const AGENT_TEXT_KEYS = [
  "agent.capabilities",
  "agent.endpoint",
  "agent.model",
  "agent.description",
  "agent.version",
  "agent.status",
];

export async function getTextRecord(
  ensName: string,
  key: string,
): Promise<string> {
  const node = namehash(ensName) as `0x${string}`;
  try {
    const value = await publicClient.readContract({
      address: RESOLVER_ADDRESS,
      abi: PUBLIC_RESOLVER_ABI,
      functionName: "text",
      args: [node, key],
    });
    return value ?? "";
  } catch {
    return "";
  }
}

export async function resolveEnsAddress(
  ensName: string,
): Promise<string | null> {
  const node = namehash(ensName) as `0x${string}`;
  try {
    const addr = await publicClient.readContract({
      address: RESOLVER_ADDRESS,
      abi: PUBLIC_RESOLVER_ABI,
      functionName: "addr",
      args: [node],
    });
    if (!addr || addr === "0x0000000000000000000000000000000000000000")
      return null;
    return addr;
  } catch {
    return null;
  }
}

export async function fetchAgentInfo(ensName: string): Promise<AgentInfo> {
  const [address, ...records] = await Promise.all([
    resolveEnsAddress(ensName),
    ...AGENT_TEXT_KEYS.map((k) => getTextRecord(ensName, k)),
  ]);

  const [capStr, endpoint, model, description, version, status] = records;

  let capabilities: string[] = [];
  try {
    capabilities = JSON.parse(capStr ?? "[]");
  } catch {
    capabilities = [];
  }

  return {
    ensName,
    address: address ?? "0x0",
    capabilities,
    endpoint: endpoint ?? "",
    model: model ?? "unknown",
    description: description ?? "",
    version: version ?? "1.0.0",
    status: status ?? "active",
  };
}

export async function fetchAllAgents(): Promise<AgentInfo[]> {
  let ensNames: string[] = [];

  // Try to read from contract first
  try {
    const names = await publicClient.readContract({
      address: AGENT_REGISTRY_ADDRESS,
      abi: AGENT_REGISTRY_ABI,
      functionName: "getActiveAgentNames",
    });
    ensNames = [...names];
  } catch {
    // Fallback: use well-known demo agents
    ensNames = [
      `researcher.${PARENT_ENS_NAME}`,
      `analyst.${PARENT_ENS_NAME}`,
      `writer.${PARENT_ENS_NAME}`,
    ];
  }

  const agents = await Promise.all(ensNames.map(fetchAgentInfo));
  return agents;
}
