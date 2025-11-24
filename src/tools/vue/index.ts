import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { parseVueTool } from "./parseVue.js";
import { updateVuePropsTool } from "./updateVueProps.js";

export function registerVueTools(server: McpServer) {
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool(
    "parse_vue",
    "Analyze a .vue file...",
    parseVueTool.schema,
    parseVueTool.handler
  );

  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool(
    "update_vue_props",
    "Add/remove/modify props in a .vue file",
    updateVuePropsTool.schema,
    updateVuePropsTool.handler
  );
}
