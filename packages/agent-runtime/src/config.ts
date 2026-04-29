import "dotenv/config";

function require(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing required env var: ${name}`);
  return val;
}

export const config = {
  openaiApiKey: require("OPENAI_API_KEY"),
  rpcUrl: require("RPC_URL"),
  agentPrivateKey: require("AGENT_PRIVATE_KEY") as `0x${string}`,
  parentEnsName: process.env["PARENT_ENS_NAME"] ?? "openagents.eth",
  parentNode: (process.env["PARENT_NODE"] ?? "0x0") as `0x${string}`,
  agentRegistryAddress: (process.env["AGENT_REGISTRY_ADDRESS"] ??
    "0x0") as `0x${string}`,
  ensResolverAddress: (process.env["ENS_RESOLVER_ADDRESS"] ??
    "0x8FADE66B79cC9f707aB26799354482EB93a5B7dD") as `0x${string}`,
  ensNameWrapperAddress: (process.env["ENS_NAME_WRAPPER_ADDRESS"] ??
    "0x0635513f179D50A207757E05759CbD106d7dFcE8") as `0x${string}`,
  port: Number(process.env["PORT"] ?? 3001),
};
