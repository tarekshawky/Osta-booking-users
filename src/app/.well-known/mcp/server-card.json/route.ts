import { serverCard } from "@/lib/mcpInfo";

// Tells AI assistants that this website has an MCP server (/mcp), before they connect to it.
export function GET() {
  return Response.json(serverCard(), {
    headers: { "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "Content-Type", "X-Content-Type-Options": "nosniff" },
  });
}
