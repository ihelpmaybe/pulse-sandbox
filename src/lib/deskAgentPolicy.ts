/**
 * Desk agent policy — signing stays human-only; MCP tools are allowlist-only.
 * Served at /agent-policy.json (public copy kept in sync via smoke-agent-policy).
 */

export const DESK_AGENT_POLICY_CONTRACT = 1 as const;

export const DESK_AGENT_SIGNING_POLICY = {
  signing: "human-only" as const,
  canBroadcast: false as const,
};

/** Must match worker/pulse_worker/report_mcp.py ALLOWLISTED_MCP_TOOLS. */
export const DESK_MCP_TOOL_ALLOWLIST = [
  "read_table",
  "abi_face",
  "contract_read",
  "erc20_balance",
  "audit_module",
  "audit_desk_community",
  "write_report_md",
  "list_reports",
  "read_report",
  "list_allowlisted_tools",
] as const;

export type DeskAgentPolicyDocument = {
  contract: typeof DESK_AGENT_POLICY_CONTRACT;
  signing: "human-only";
  canBroadcast: false;
  tools: string[];
  rpc: {
    selection: "desk-ui-only";
    readPath: "/__sandbox/mcp-rpc";
    proxyPath: "/rpc-proxy";
    note: string;
  };
  worker: {
    base: string;
    healthPath: string;
  };
};

export function deskAgentPolicyDocument(): DeskAgentPolicyDocument {
  return {
    contract: DESK_AGENT_POLICY_CONTRACT,
    ...DESK_AGENT_SIGNING_POLICY,
    tools: [...DESK_MCP_TOOL_ALLOWLIST],
    rpc: {
      selection: "desk-ui-only",
      readPath: "/__sandbox/mcp-rpc",
      proxyPath: "/rpc-proxy",
      note:
        "PulseChain reads use the RPC URL selected in the desk UI (mini node when attached). MCP clients cannot set a remote URL without the operator pasting it in the desk.",
    },
    worker: {
      base: "http://127.0.0.1:8766",
      healthPath: "/health",
    },
  };
}