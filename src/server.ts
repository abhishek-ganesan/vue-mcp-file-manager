// src/server.ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerAllTools } from "./index.js"; // your folder-based tools

// 1️⃣ Create MCP server instance
export const server = new McpServer({
  name: "vue-file-manager-mcp",
  version: "0.1.0",
});

// 2️⃣ Register all tools
registerAllTools(server);

// 4️⃣ Start server over stdio
async function main() {
  try {
    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.log("Vue File Manager MCP Server running on stdio");
    console.log("Ready for Cursor connection...");
  } catch (err) {
    console.error("Fatal error in server:", err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Unhandled error in main():", err);
  process.exit(1);
});
