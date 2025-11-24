import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerFileTools } from "./tools/file/index.js";
import { registerVueTools } from "./tools/vue/index.js";

export function registerAllTools(server: McpServer) {
  registerFileTools(server);
  registerVueTools(server);
}
