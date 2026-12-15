import { SITE_URL } from "@/lib/siteUrl";

// Who the MCP server says it is, in one place: the server itself and its card must say the same.
export const MCP_SERVER = {
  name: "com.ostaservices/osta-services",
  title: "Osta Services",
  version: "1.0.0",
  description: "Services, prices, areas, company facts and booking links for Osta Services (UAE).",
};
export const MCP_PATH = "/mcp";
export const MCP_PROTOCOL_VERSIONS = ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26"];
export const MCP_CAPABILITIES = { tools: { listChanged: false } };

// The server card. Two drafts of it are in use: the published extension (name, version, remotes) and the first proposal, SEP-1649
// (serverInfo, transport, capabilities), which readiness checkers still look for. The names do not clash, so one file answers both.
export function serverCard() {
  const endpoint = `${SITE_URL}${MCP_PATH}`;
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    ...MCP_SERVER,
    websiteUrl: SITE_URL,
    remotes: [{ type: "streamable-http", url: endpoint, supportedProtocolVersions: MCP_PROTOCOL_VERSIONS }],
    protocolVersion: MCP_PROTOCOL_VERSIONS[0],
    serverInfo: { name: MCP_SERVER.name, title: MCP_SERVER.title, version: MCP_SERVER.version },
    transport: { type: "streamable-http", endpoint },
    capabilities: MCP_CAPABILITIES,
    authentication: { required: false, schemes: [] },
  };
}
