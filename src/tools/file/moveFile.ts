import { z } from "zod";
import fs from "fs/promises";

export const moveFileTool = {
  schema: {
    source: z.string().describe("Source file path"),
    destination: z.string().describe("Destination file path"),
  },

  handler: async ({ source, destination }: { source: string; destination: string }) => {
    try {
      await fs.rename(source, destination);

      return {
        content: [
          {
            type: "text",
            text: `Moved file:\nFrom: ${source}\nTo:   ${destination}`,
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error moving file: ${err.message}`,
          },
        ],
      };
    }
  },
};
