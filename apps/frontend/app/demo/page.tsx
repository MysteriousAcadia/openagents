"use client";

import { useState } from "react";
import { submitTask } from "@/lib/api";
import { ResolutionLog, StepLog } from "@/components/ExecutionLog";
import type { OrchestratorResponse } from "@/lib/types";

const EXAMPLE_TASKS = [
  "Research the current state of AI agents in DeFi and write a brief report",
  "Analyze the pros and cons of ENS for AI agent identity and summarize findings",
  "Research zero-knowledge proofs and produce an executive summary for a non-technical audience",
];

export default function DemoPage() {
  const [task, setTask] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [result, setResult] = useState<OrchestratorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"result" | "steps" | "ens-log">(
    "result",
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!task.trim()) return;

    setStatus("loading");
    setResult(null);
    setError(null);

    try {
      const res = await submitTask(task.trim());
      setResult(res);
      setStatus("done");
    } catch (err) {
      setError(String(err));
      setStatus("error");
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Live Demo</h1>
        <p className="text-white/50">
          Submit a task. The orchestrator will discover agents via ENS, read
          their text records, plan execution, resolve each endpoint from ENS,
          and delegate.
        </p>
      </div>

      {/* Task Form */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <label className="block text-xs font-mono text-white/40 uppercase tracking-widest mb-3">
            Task
          </label>
          <textarea
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Describe a task for the agent network..."
            rows={3}
            maxLength={2000}
            className="w-full bg-transparent text-white placeholder-white/20 resize-none focus:outline-none text-sm leading-relaxed"
          />
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
            <span className="text-xs text-white/20 font-mono">
              {task.length}/2000
            </span>
            <button
              type="submit"
              disabled={status === "loading" || !task.trim()}
              className="px-5 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
            >
              {status === "loading" ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Orchestrating via ENS...
                </span>
              ) : (
                "Run Task"
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Example Tasks */}
      {status === "idle" && (
        <div className="mb-8">
          <p className="text-xs font-mono text-white/30 mb-2 uppercase tracking-widest">
            Examples
          </p>
          <div className="flex flex-col gap-2">
            {EXAMPLE_TASKS.map((t) => (
              <button
                key={t}
                onClick={() => setTask(t)}
                className="text-left text-sm text-white/50 hover:text-white/80 transition-colors px-3 py-2 rounded-lg hover:bg-white/5 border border-transparent hover:border-white/10"
              >
                "{t}"
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Loading state */}
      {status === "loading" && (
        <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-6 text-center">
          <div className="w-8 h-8 border-2 border-brand-500/40 border-t-brand-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60 text-sm">
            Discovering agents via ENS → Planning task → Resolving endpoints →
            Delegating...
          </p>
        </div>
      )}

      {/* Error */}
      {status === "error" && error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300 text-sm font-mono">
          {error}
        </div>
      )}

      {/* Results */}
      {status === "done" && result && (
        <div className="space-y-4">
          {/* Summary bar */}
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-mono text-white/30">
              agents used:
            </span>
            {result.agentsUsed.map((a) => (
              <span
                key={a}
                className="font-mono text-xs bg-brand-500/20 text-brand-400 border border-brand-500/30 rounded-full px-2 py-0.5"
              >
                {a}
              </span>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-white/10">
            {(["result", "steps", "ens-log"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-mono transition-colors border-b-2 -mb-px ${
                  activeTab === tab
                    ? "border-brand-500 text-brand-400"
                    : "border-transparent text-white/40 hover:text-white/70"
                }`}
              >
                {tab === "ens-log"
                  ? "ENS Log"
                  : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {activeTab === "result" && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-5">
              <p className="text-white/80 text-sm whitespace-pre-wrap leading-relaxed">
                {result.result}
              </p>
            </div>
          )}

          {activeTab === "steps" && <StepLog steps={result.steps} />}

          {activeTab === "ens-log" && (
            <ResolutionLog log={result.resolutionLog} />
          )}
        </div>
      )}
    </div>
  );
}
