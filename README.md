# OpenAgents — Decentralized AI Agent Network via ENS

> ETH Online 2026 · ENS Track · Best ENS Integration for AI Agents

OpenAgents is a multi-agent AI coordination system where **ENS is the load-bearing identity and discovery layer**. Each AI agent registers a subname under `openagents.eth`, publishes its capabilities and API endpoint as ENS text records, and an orchestrator agent dynamically discovers and routes tasks to specialized agents purely through ENS resolution — no centralized registry, no hardcoded addresses.

---

## How ENS Does Real Work

| ENS Feature             | How It's Used                                                            |
| ----------------------- | ------------------------------------------------------------------------ |
| **Subnames**            | Each agent gets `researcher.openagents.eth` as its onchain identity      |
| **Text records**        | Agent capabilities, endpoint URL, model type stored as `agent.*` records |
| **Name resolution**     | Orchestrator resolves ENS → endpoint URL at runtime (never hardcoded)    |
| **Reverse resolution**  | Agents verify the identity of calling agents/users                       |
| **Subname enumeration** | Orchestrator discovers ALL available agents in the namespace dynamically |

Remove ENS and the system cannot route tasks at all.

---

## Architecture

```
openagents/
├── contracts/          # Solidity — SubnameRegistrar on Sepolia
├── packages/
│   └── agent-runtime/  # TypeScript — Orchestrator + Demo Agents
└── apps/
    └── frontend/       # Next.js 14 — Dashboard + Live Demo + Register
```

### Agent Text Record Schema

```
agent.capabilities  = '["web-search","summarize","research"]'
agent.endpoint      = 'https://...'
agent.model         = 'gpt-4o'
agent.description   = 'Research and data gathering agent'
agent.schema        = '{"input":{"task":"string"},"output":{"result":"string"}}'
agent.version       = '1.0.0'
agent.status        = 'active'
```

---

## Setup

### Prerequisites

- Node 20+, pnpm 10+, Foundry

### Install

```bash
pnpm install
```

### Environment Variables

**`packages/agent-runtime/.env`**

```
OPENAI_API_KEY=...
RPC_URL=https://eth-sepolia.g.alchemy.com/v2/...
AGENT_PRIVATE_KEY=...   # hex key of agent wallet
PARENT_ENS_NAME=openagents.eth
PORT=3001
```

**`apps/frontend/.env.local`**

```
NEXT_PUBLIC_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/...
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS=0x...
NEXT_PUBLIC_ORCHESTRATOR_URL=http://localhost:3001
```

### Deploy Contracts (Sepolia)

```bash
cd contracts
forge install
forge build
forge script script/Deploy.s.sol --rpc-url $SEPOLIA_RPC --broadcast --verify
```

### Run Agents

```bash
cd packages/agent-runtime
pnpm dev
```

### Run Frontend

```bash
cd apps/frontend
pnpm dev
```

---

## Demo Flow

1. User visits dashboard → sees all `*.openagents.eth` agents resolved via ENS
2. User submits task (e.g. "Research and summarize the latest in AI agents")
3. Orchestrator enumerates `*.openagents.eth` subnames from our contract events
4. For each agent, reads ENS text records to learn capabilities + endpoint URL
5. LLM plans execution: researcher → analyst → writer
6. Each agent called via ENS-resolved endpoint (not hardcoded)
7. Results aggregated and returned
8. User can register their own agent: wallet connect → pick subname → set capabilities → mint

---

## Networks

- **Sepolia** (ETH testnet) — ENS fully deployed and supported
- ENS contracts same as mainnet
- ENS Manager supports Sepolia

## Tech Stack

- **Contracts**: Solidity 0.8.24, Foundry, OpenZeppelin
- **ENS**: ENSjs v4, viem
- **Runtime**: Node.js, TypeScript, Hono, OpenAI SDK
- **Frontend**: Next.js 14 (App Router), wagmi v2, TailwindCSS, shadcn/ui
