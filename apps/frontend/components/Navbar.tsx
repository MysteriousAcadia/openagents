"use client";

import Link from "next/link";
import dynamic from "next/dynamic";

// ConnectButton uses browser APIs — load it client-side only
const ConnectButton = dynamic(
  () => import("@rainbow-me/rainbowkit").then((m) => m.ConnectButton),
  { ssr: false },
);

export function Navbar() {
  return (
    <nav className="border-b border-white/10 bg-brand-900/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-xl font-bold text-white">
              Open
              <span className="text-brand-500 group-hover:text-indigo-400 transition-colors">
                Agents
              </span>
            </span>
            <span className="text-xs text-white/40 font-mono mt-1">
              via ENS
            </span>
          </Link>
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className="text-sm text-white/70 hover:text-white transition-colors"
            >
              Registry
            </Link>
            <Link
              href="/demo"
              className="text-sm text-white/70 hover:text-white transition-colors"
            >
              Live Demo
            </Link>
            <Link
              href="/register"
              className="text-sm text-white/70 hover:text-white transition-colors"
            >
              Register Agent
            </Link>
          </div>
        </div>
        <ConnectButton chainStatus="icon" showBalance={false} />
      </div>
    </nav>
  );
}
