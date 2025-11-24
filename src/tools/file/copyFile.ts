import { z } from "zod";
import fs from "fs/promises";

export const copyFileTool = {
  schema: {
    source: z.string().describe("Source file path"),
    destination: z.string().describe("Destination file path"),
  },

  handler: async ({ source, destination }: { source: string; destination: string }) => {
    try {
      await fs.copyFile(source, destination);

      return {
        content: [
          {
            type: "text",
            text: `Copied file:\nFrom: ${source}\nTo:   ${destination}`,
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error copying file: ${err.message}`,
          },
        ],
      };
    }
  },
};
