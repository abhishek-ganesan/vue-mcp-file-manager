import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { listFilesTool } from "./listFiles.js";
import { readFileTool } from "./readFile.js";
import { writeFileTool } from "./writeFile.js";
import { deleteFileTool } from "./deleteFile.js";
import { copyFileTool } from "./copyFile.js";
import { moveFileTool } from "./moveFile.js";
import { renameFileTool } from "./renameFile.js";

export function registerFileTools(server: McpServer) {
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("list_files", "List files in a directory", listFilesTool.schema, listFilesTool.handler);
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("read_file", "Read a file", readFileTool.schema, readFileTool.handler);
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("write_file", "Write a file", writeFileTool.schema, writeFileTool.handler);
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("delete_file", "Delete a file", deleteFileTool.schema, deleteFileTool.handler);
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("copy_file", "Copy a file", copyFileTool.schema, copyFileTool.handler);
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("move_file", "Move a file", moveFileTool.schema, moveFileTool.handler);
  // @ts-expect-error Using legacy MCP tool API (works in Cursor)
  server.tool("rename_file", "Rename a file", renameFileTool.schema, renameFileTool.handler);
}
