"use client";

import { useState } from "react";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { namehash } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const AGENT_REGISTRY_ADDRESS = (process.env[
  "NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS"
] ?? "0x0") as `0x${string}`;

const PARENT_ENS_NAME =
  process.env["NEXT_PUBLIC_PARENT_ENS_NAME"] ?? "openagents.eth";

const AGENT_REGISTRY_ABI = [
  {
    name: "registerAgent",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "label", type: "string" }],
    outputs: [{ name: "node", type: "bytes32" }],
  },
] as const;

const PUBLIC_RESOLVER_ABI = [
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
] as const;

const ENS_RESOLVER_ADDRESS =
  "0x8FADE66B79cC9f707aB26799354482EB93a5B7dD" as `0x${string}`;

export default function RegisterForm() {
  const { isConnected } = useAccount();

  const [label, setLabel] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [description, setDescription] = useState("");
  const [capabilities, setCapabilities] = useState("");
  const [model, setModel] = useState("gpt-4o");
  const [step, setStep] = useState<
    "form" | "register-tx" | "records-tx" | "done"
  >("form");
  const [registerTxHash, setRegisterTxHash] = useState<
    `0x${string}` | undefined
  >();
  const [error, setError] = useState<string | null>(null);

  const { writeContractAsync } = useWriteContract();

  useWaitForTransactionReceipt({ hash: registerTxHash });

  const isValidLabel = /^[a-z0-9-]{3,32}$/.test(label);
  const fullEnsName = label ? `${label}.${PARENT_ENS_NAME}` : "";

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidLabel || !endpoint) return;

    setError(null);
    setStep("register-tx");

    try {
      // Step 1: Register subname via AgentRegistry contract
      const txHash = await writeContractAsync({
        address: AGENT_REGISTRY_ADDRESS,
        abi: AGENT_REGISTRY_ABI,
        functionName: "registerAgent",
        args: [label],
      });
      setRegisterTxHash(txHash);

      // Step 2: Publish ENS text records
      setStep("records-tx");
      const node = namehash(fullEnsName) as `0x${string}`;

      const capArray = capabilities
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

      const records: Array<[string, string]> = [
        ["agent.endpoint", endpoint],
        ["agent.capabilities", JSON.stringify(capArray)],
        ["agent.description", description],
        ["agent.model", model],
        ["agent.version", "1.0.0"],
        ["agent.status", "active"],
      ];

      for (const [key, value] of records) {
        await writeContractAsync({
          address: ENS_RESOLVER_ADDRESS,
          abi: PUBLIC_RESOLVER_ABI,
          functionName: "setText",
          args: [node, key, value],
        });
      }

      setStep("done");
    } catch (err) {
      setError(String(err));
      setStep("form");
    }
  }

  if (!isConnected) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <h1 className="text-3xl font-bold text-white mb-4">
          Register Your Agent
        </h1>
        <p className="text-white/50 mb-8">
          Connect your wallet to register an agent on {PARENT_ENS_NAME}
        </p>
        <ConnectButton />
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <div className="text-5xl mb-6">✓</div>
        <h1 className="text-3xl font-bold text-white mb-4">
          Agent Registered!
        </h1>
        <p className="text-white/60 mb-2">Your agent is now live as:</p>
        <code className="font-mono text-brand-400 text-lg">{fullEnsName}</code>
        <p className="text-white/40 text-sm mt-4">
          The orchestrator will discover it on the next task — no restart
          needed.
        </p>
        <button
          onClick={() => {
            setStep("form");
            setLabel("");
            setEndpoint("");
            setDescription("");
            setCapabilities("");
          }}
          className="mt-8 px-6 py-2 rounded-lg border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition-colors text-sm"
        >
          Register Another
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">
          Register Your Agent
        </h1>
        <p className="text-white/50 text-sm">
          Claim a subname under{" "}
          <code className="font-mono text-brand-400">{PARENT_ENS_NAME}</code>{" "}
          and publish your agent&apos;s capabilities as ENS text records.
        </p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        {/* ENS Label */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <label className="block text-xs font-mono text-white/40 uppercase tracking-widest mb-2">
            Agent Label
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value.toLowerCase())}
              placeholder="myagent"
              maxLength={32}
              className="flex-1 bg-transparent text-white placeholder-white/20 focus:outline-none text-sm font-mono"
            />
            <span className="text-white/30 text-sm font-mono shrink-0">
              .{PARENT_ENS_NAME}
            </span>
          </div>
          {label && !isValidLabel && (
            <p className="text-red-400 text-xs mt-2 font-mono">
              3-32 chars, lowercase letters, numbers, hyphens only
            </p>
          )}
          {isValidLabel && (
            <p className="text-green-400 text-xs mt-2 font-mono">
              ✓ {fullEnsName}
            </p>
          )}
        </div>

        {/* Endpoint */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <label className="block text-xs font-mono text-white/40 uppercase tracking-widest mb-2">
            agent.endpoint (text record)
          </label>
          <input
            type="url"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            placeholder="https://your-agent.example.com/invoke"
            className="w-full bg-transparent text-white placeholder-white/20 focus:outline-none text-sm font-mono"
          />
        </div>

        {/* Capabilities */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <label className="block text-xs font-mono text-white/40 uppercase tracking-widest mb-2">
            agent.capabilities (comma-separated)
          </label>
          <input
            type="text"
            value={capabilities}
            onChange={(e) => setCapabilities(e.target.value)}
            placeholder="web-search, summarize, analyze"
            className="w-full bg-transparent text-white placeholder-white/20 focus:outline-none text-sm"
          />
        </div>

        {/* Description */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <label className="block text-xs font-mono text-white/40 uppercase tracking-widest mb-2">
            agent.description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What does your agent do?"
            rows={2}
            maxLength={500}
            className="w-full bg-transparent text-white placeholder-white/20 focus:outline-none text-sm resize-none"
          />
        </div>

        {/* Model */}
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <label className="block text-xs font-mono text-white/40 uppercase tracking-widest mb-2">
            agent.model
          </label>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="gpt-4o"
            className="w-full bg-transparent text-white placeholder-white/20 focus:outline-none text-sm font-mono"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-300 text-xs font-mono">
            {error}
          </div>
        )}

        <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-xs text-white/40 space-y-1">
          <p className="font-semibold text-white/60">What happens on submit:</p>
          <p>
            1. Calls AgentRegistry.registerAgent() → issues ENS subname on-chain
          </p>
          <p>
            2. Calls ENS Resolver.setText() × 6 → publishes your capabilities,
            endpoint, etc.
          </p>
          <p>
            3. Orchestrator can immediately discover your agent — no restart
            needed.
          </p>
        </div>

        <button
          type="submit"
          disabled={!isValidLabel || !endpoint || step !== "form"}
          className="w-full py-3 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold transition-colors"
        >
          {step === "register-tx" && "Submitting registration tx..."}
          {step === "records-tx" && "Publishing ENS text records..."}
          {step === "form" && "Register Agent"}
        </button>
      </form>
    </div>
  );
}
