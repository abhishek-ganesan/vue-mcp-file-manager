import { z } from "zod";
import fs from "fs/promises";

export const readFileTool = {
  schema: {
    path: z.string().describe("Path of the file to read"),
  },

  handler: async ({ path }: { path: string }) => {
    try {
      const data = await fs.readFile(path, "utf-8");

      return {
        content: [
          {
            type: "text",
            text: data,
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error reading file: ${err.message}`,
          },
        ],
      };
    }
  },
};
