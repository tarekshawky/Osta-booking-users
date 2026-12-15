import { createMcpHandler, fromJsonSchema, McpServer } from "@modelcontextprotocol/server";
import { AGENT_TOOLS, BOOKING_LINK_TOOL } from "@/lib/agentTools";
import { MCP_CAPABILITIES, MCP_SERVER } from "@/lib/mcpInfo";

export const dynamic = "force-dynamic";

// The website's MCP server: AI assistants connect to /mcp and use the tools in lib/agentTools. Open to everyone and read-only: it
// knows no customer, takes no login and keeps nothing between requests.
const handler = createMcpHandler(
  () => {
    const server = new McpServer(MCP_SERVER, {
      capabilities: MCP_CAPABILITIES,
      instructions: "Public information about Osta Services, an AC and home maintenance company in the UAE. Prices are in AED. Bookings are completed by the customer on the website or WhatsApp; use get_booking_link to give them the form.",
    });
    for (const tool of [...AGENT_TOOLS, BOOKING_LINK_TOOL]) {
      server.registerTool(
        tool.name,
        { title: tool.title, description: tool.description, inputSchema: fromJsonSchema<Record<string, unknown>>(tool.inputSchema), annotations: { readOnlyHint: true, openWorldHint: false } },
        async (args) => {
          try {
            const data = await tool.run(args);
            return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data };
          } catch {
            return { isError: true, content: [{ type: "text", text: "This information is not available right now. Try again in a minute." }] };
          }
        },
      );
    }
    return server;
  },
  { maxRequestBodySize: 64 * 1024 },
);

// Browser-based assistants call it from their own address. Safe: there is no cookie or login here for another site to borrow.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id",
};

async function serve(request: Request) {
  const res = await handler.fetch(request);
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export { serve as GET, serve as POST, serve as DELETE };
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
