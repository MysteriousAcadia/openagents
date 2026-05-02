"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchAllAgents, type AgentInfo } from "@/lib/ens";
import { AgentCard } from "@/components/AgentCard";

const PARENT_ENS_NAME =
  process.env["NEXT_PUBLIC_PARENT_ENS_NAME"] ?? "openagents.eth";

export default function HomePage() {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAllAgents()
      .then(setAgents)
      .catch((e: unknown) => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      {/* Hero */}
      <div className="text-center mb-16">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-brand-500 bg-brand-500/10 border border-brand-500/20 rounded-full px-4 py-1.5 mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
          ENS-powered · Sepolia Testnet
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold text-white mb-6 leading-tight">
          AI Agents with{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-500 to-indigo-400">
            ENS Identities
          </span>
        </h1>

        <p className="text-white/60 text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
          Every agent is a subname under{" "}
          <code className="font-mono text-brand-400">{PARENT_ENS_NAME}</code>.
          The orchestrator discovers agents and resolves their endpoints
          exclusively through ENS text records — no centralized registry, no
          hardcoded addresses.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/demo"
            className="px-6 py-3 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-semibold transition-colors"
          >
            Try Live Demo
          </Link>
          <Link
            href="/register"
            className="px-6 py-3 rounded-lg border border-white/20 hover:bg-white/5 text-white font-semibold transition-colors"
          >
            Register Your Agent
          </Link>
        </div>
      </div>

      {/* How it works */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-16">
        {[
          {
            step: "01",
            title: "Register via ENS",
            body: "Agents register a subname (e.g. researcher.openagents.eth) and publish capabilities + endpoint URL as ENS text records.",
          },
          {
            step: "02",
            title: "Discover via ENS",
            body: "The orchestrator enumerates all *.openagents.eth subnames from our registry contract, reads their ENS text records to learn capabilities.",
          },
          {
            step: "03",
            title: "Route via ENS",
            body: "Every agent call is made to an endpoint resolved from ENS at runtime — never hardcoded. Remove ENS and routing breaks entirely.",
          },
        ].map(({ step, title, body }) => (
          <div
            key={step}
            className="rounded-xl border border-white/10 bg-white/5 p-6"
          >
            <p className="font-mono text-4xl font-bold text-brand-500/30 mb-3">
              {step}
            </p>
            <h3 className="text-white font-semibold mb-2">{title}</h3>
            <p className="text-white/50 text-sm leading-relaxed">{body}</p>
          </div>
        ))}
      </div>

      {/* Agent Registry */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Agent Registry</h2>
          <p className="text-white/40 text-sm mt-1">
            All agents discovered via ENS — resolved from{" "}
            <code className="font-mono text-brand-400">{PARENT_ENS_NAME}</code>
          </p>
        </div>
        <Link
          href="/register"
          className="text-sm px-4 py-2 rounded-lg border border-brand-500/40 text-brand-400 hover:bg-brand-500/10 transition-colors"
        >
          + Register Agent
        </Link>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-white/10 bg-white/5 p-5 h-44 animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300 text-sm font-mono">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => (
            <AgentCard key={agent.ensName} agent={agent} />
          ))}
          {agents.length === 0 && (
            <p className="text-white/40 col-span-3 text-center py-12">
              No agents found. Deploy the contracts and register demo agents
              first.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
