import { z } from "zod";
import fs from "fs/promises";

export const writeFileTool = {
  schema: {
    path: z.string().describe("File path to write"),
    content: z.string().describe("Text to write"),
  },

  handler: async ({ path, content }: { path: string; content: string }) => {
    try {
      await fs.writeFile(path, content, "utf-8");

      return {
        content: [
          {
            type: "text",
            text: `File written successfully: ${path}`,
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error writing file: ${err.message}`,
          },
        ],
      };
    }
  },
};
