/**
 * ENS helpers — all agent discovery and resolution goes through here.
 * This is the core of why ENS is load-bearing: every endpoint URL,
 * every agent address, every capability list comes from ENS text records.
 * Remove ENS and the orchestrator cannot route tasks.
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  namehash,
  labelhash,
  encodeFunctionData,
  getAddress,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";
import { config } from "./config.js";
import type { AgentTextRecords, ResolvedAgent } from "./types.js";

// ─── Clients ─────────────────────────────────────────────────────────────────

export const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(config.rpcUrl),
});

export const walletAccount = privateKeyToAccount(config.agentPrivateKey);

export const walletClient = createWalletClient({
  account: walletAccount,
  chain: sepolia,
  transport: http(config.rpcUrl),
});

// ─── ENS Public Resolver ABI (minimal) ───────────────────────────────────────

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
    name: "setText",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
      { name: "value", type: "string" },
    ],
    outputs: [],
  },
  {
    name: "addr",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "setAddr",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "coinType", type: "uint256" },
      { name: "a", type: "bytes" },
    ],
    outputs: [],
  },
] as const;

// ─── AgentRegistry ABI (minimal — matches deployed contract) ─────────────────

const AGENT_REGISTRY_ABI = [
  {
    name: "getActiveAgentNames",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "names", type: "string[]" }],
  },
  {
    name: "getAllLabels",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string[]" }],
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
  {
    name: "registerAgent",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "label", type: "string" }],
    outputs: [{ name: "node", type: "bytes32" }],
  },
] as const;

// ─── ENS Name → node ─────────────────────────────────────────────────────────

export function ensNode(name: string): `0x${string}` {
  return namehash(name) as `0x${string}`;
}

// ─── Read a single text record ────────────────────────────────────────────────

export async function getTextRecord(
  ensName: string,
  key: string,
): Promise<string> {
  const node = ensNode(ensName);
  try {
    const value = await publicClient.readContract({
      address: config.ensResolverAddress,
      abi: PUBLIC_RESOLVER_ABI,
      functionName: "text",
      args: [node, key],
    });
    return value ?? "";
  } catch {
    return "";
  }
}

// ─── Read all agent text records for a name ──────────────────────────────────

const AGENT_RECORD_KEYS: (keyof AgentTextRecords)[] = [
  "agent.capabilities",
  "agent.endpoint",
  "agent.model",
  "agent.description",
  "agent.schema",
  "agent.version",
  "agent.status",
];

export async function getAgentRecords(
  ensName: string,
): Promise<Partial<AgentTextRecords>> {
  const results = await Promise.all(
    AGENT_RECORD_KEYS.map((key) => getTextRecord(ensName, key)),
  );

  const records: Partial<AgentTextRecords> = {};
  AGENT_RECORD_KEYS.forEach((key, i) => {
    records[key] = results[i];
  });
  return records;
}

// ─── Resolve ENS name → Ethereum address ─────────────────────────────────────

export async function resolveAddress(
  ensName: string,
): Promise<`0x${string}` | null> {
  try {
    const node = ensNode(ensName);
    const addr = await publicClient.readContract({
      address: config.ensResolverAddress,
      abi: PUBLIC_RESOLVER_ABI,
      functionName: "addr",
      args: [node],
    });
    if (!addr || addr === "0x0000000000000000000000000000000000000000")
      return null;
    return getAddress(addr) as `0x${string}`;
  } catch {
    return null;
  }
}

// ─── Discover all active agents from the AgentRegistry contract ──────────────

export async function discoverAgents(): Promise<ResolvedAgent[]> {
  // Step 1: Get all active ENS names from our registry contract
  let ensNames: readonly string[];
  try {
    ensNames = await publicClient.readContract({
      address: config.agentRegistryAddress,
      abi: AGENT_REGISTRY_ABI,
      functionName: "getActiveAgentNames",
    });
  } catch (err) {
    console.warn(
      "[ENS] Could not read AgentRegistry, using fallback agents:",
      err,
    );
    // Fallback for local dev: discover built-in demo agents
    ensNames = [
      `researcher.${config.parentEnsName}`,
      `analyst.${config.parentEnsName}`,
      `writer.${config.parentEnsName}`,
    ];
  }

  // Step 2: For each agent name, resolve address + read text records from ENS
  const agents = await Promise.all(
    ensNames.map(async (name): Promise<ResolvedAgent | null> => {
      const [address, records] = await Promise.all([
        resolveAddress(name),
        getAgentRecords(name),
      ]);

      const endpoint = records["agent.endpoint"];
      if (!endpoint) {
        console.warn(`[ENS] No endpoint found for ${name}, skipping`);
        return null;
      }

      let capabilities: string[] = [];
      try {
        capabilities = JSON.parse(records["agent.capabilities"] ?? "[]");
      } catch {
        capabilities = [];
      }

      return {
        ensName: name,
        address: address ?? "0x0000000000000000000000000000000000000000",
        capabilities,
        endpoint,
        model: records["agent.model"] ?? "unknown",
        description: records["agent.description"] ?? "",
        version: records["agent.version"] ?? "1.0.0",
        status: records["agent.status"] ?? "active",
      };
    }),
  );

  return agents.filter((a): a is ResolvedAgent => a !== null);
}

// ─── Set a text record on a name (agent self-registration) ───────────────────

export async function setTextRecord(
  ensName: string,
  key: string,
  value: string,
): Promise<`0x${string}`> {
  const node = ensNode(ensName);
  const hash = await walletClient.writeContract({
    address: config.ensResolverAddress,
    abi: PUBLIC_RESOLVER_ABI,
    functionName: "setText",
    args: [node, key, value],
  });
  return hash;
}

// ─── Publish all agent text records at once ───────────────────────────────────

export async function publishAgentRecords(
  ensName: string,
  records: Partial<AgentTextRecords>,
): Promise<void> {
  const entries = Object.entries(records) as [keyof AgentTextRecords, string][];
  // Publish sequentially to avoid nonce conflicts
  for (const [key, value] of entries) {
    if (value) {
      const txHash = await setTextRecord(ensName, key, value);
      console.log(`[ENS] setText(${ensName}, "${key}") → ${txHash}`);
    }
  }
}
