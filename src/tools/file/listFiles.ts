import { z } from "zod";
import fs from "fs/promises";

export const listFilesTool = {
  schema: {
    path: z.string().describe("Folder path to list"),
  },

  handler: async ({ path }: { path: string }) => {
    try {
      const entries = await fs.readdir(path, { withFileTypes: true });

      const results = entries.map((e) => ({
        name: e.name,
        type: e.isDirectory() ? "directory" : "file",
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error listing files: ${err.message}`,
          },
        ],
      };
    }
  },
};
