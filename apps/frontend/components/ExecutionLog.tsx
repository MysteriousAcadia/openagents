"use client";

import clsx from "clsx";
import type { OrchestratorResponse } from "@/lib/types";

interface ResolutionLogProps {
  log: OrchestratorResponse["resolutionLog"];
}

export function ResolutionLog({ log }: ResolutionLogProps) {
  if (log.length === 0) return null;

  return (
    <div className="rounded-xl border border-white/10 bg-black/40 p-4">
      <p className="text-xs font-mono text-white/40 uppercase tracking-widest mb-3">
        ENS Resolution Log
      </p>
      <div className="space-y-2">
        {log.map((entry, i) => (
          <div
            key={i}
            className="font-mono text-xs border border-white/5 rounded-lg bg-white/5 p-3 space-y-1"
          >
            <div className="flex items-center gap-2">
              <span className="text-brand-500">resolve</span>
              <span className="text-white font-semibold">{entry.ensName}</span>
            </div>
            <div className="flex items-center gap-2 pl-3">
              <span className="text-white/30">→ addr</span>
              <span className="text-green-400">{entry.resolvedAddress}</span>
            </div>
            <div className="flex items-center gap-2 pl-3">
              <span className="text-white/30">→ endpoint</span>
              <span className="text-blue-400 break-all">{entry.endpoint}</span>
            </div>
            <div className="pl-3 text-white/20">
              {new Date(entry.timestamp).toISOString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface StepLogProps {
  steps: OrchestratorResponse["steps"];
}

export function StepLog({ steps }: StepLogProps) {
  if (steps.length === 0) return null;

  return (
    <div className="space-y-3">
      {steps.map((step, i) => (
        <div
          key={i}
          className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-2"
        >
          <div className="flex items-center gap-2">
            <span className="text-xs bg-brand-500/20 text-brand-500 border border-brand-500/30 rounded-full px-2 py-0.5 font-mono">
              step {i + 1}
            </span>
            <span className="font-mono text-sm text-brand-400">
              {step.agentEns}
            </span>
          </div>
          <p className="text-white/50 text-xs">{step.instruction}</p>
          <div className="bg-black/30 rounded-lg p-3">
            <p className="text-white/80 text-sm whitespace-pre-wrap leading-relaxed line-clamp-6">
              {step.output}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
