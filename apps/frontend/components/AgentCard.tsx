"use client";

import clsx from "clsx";
import type { AgentInfo } from "@/lib/ens";

const CAPABILITY_COLORS: Record<string, string> = {
  "web-search": "bg-blue-500/20 text-blue-300 border-blue-500/30",
  research: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  analyze: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  insights: "bg-violet-500/20 text-violet-300 border-violet-500/30",
  trends: "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30",
  write: "bg-green-500/20 text-green-300 border-green-500/30",
  summarize: "bg-teal-500/20 text-teal-300 border-teal-500/30",
  "data-analysis": "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
};

function CapabilityBadge({ cap }: { cap: string }) {
  const color =
    CAPABILITY_COLORS[cap] ?? "bg-white/10 text-white/60 border-white/20";
  return (
    <span
      className={clsx(
        "text-xs px-2 py-0.5 rounded-full border font-mono",
        color,
      )}
    >
      {cap}
    </span>
  );
}

function truncateAddress(addr: string): string {
  if (!addr || addr === "0x0") return "not resolved";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

interface AgentCardProps {
  agent: AgentInfo;
}

export function AgentCard({ agent }: AgentCardProps) {
  const isActive = agent.status === "active";

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/8 transition-colors p-5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-sm text-brand-500 font-semibold">
            {agent.ensName}
          </p>
          <p className="text-white/50 text-xs mt-0.5 font-mono">
            {truncateAddress(agent.address)}
          </p>
        </div>
        <span
          className={clsx(
            "text-xs px-2 py-0.5 rounded-full border font-mono shrink-0",
            isActive
              ? "bg-green-500/20 text-green-300 border-green-500/30"
              : "bg-red-500/20 text-red-300 border-red-500/30",
          )}
        >
          {agent.status}
        </span>
      </div>

      {/* Description */}
      <p className="text-white/70 text-sm leading-relaxed">
        {agent.description || "No description."}
      </p>

      {/* Capabilities */}
      <div className="flex flex-wrap gap-1.5">
        {agent.capabilities.map((cap) => (
          <CapabilityBadge key={cap} cap={cap} />
        ))}
      </div>

      {/* Footer meta */}
      <div className="flex items-center gap-4 pt-1 border-t border-white/5">
        <span className="text-xs text-white/30 font-mono">
          model: {agent.model}
        </span>
        <span className="text-xs text-white/30 font-mono">
          v{agent.version}
        </span>
      </div>
    </div>
  );
}
