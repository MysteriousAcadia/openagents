"use client";

import { http, createConfig } from "wagmi";
import { sepolia } from "wagmi/chains";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";

export const wagmiConfig = getDefaultConfig({
  appName: "OpenAgents",
  projectId:
    process.env["NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID"] ?? "openagents-dev",
  chains: [sepolia],
  transports: {
    [sepolia.id]: http(process.env["NEXT_PUBLIC_RPC_URL"] ?? ""),
  },
  ssr: true,
});
