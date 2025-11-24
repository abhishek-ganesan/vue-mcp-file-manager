import { z } from "zod";
import fs from "fs/promises";

export const deleteFileTool = {
  schema: {
    path: z.string().describe("Path of the file to delete"),
  },

  handler: async ({ path }: { path: string }) => {
    try {
      await fs.unlink(path);

      return {
        content: [
          {
            type: "text",
            text: `Deleted file: ${path}`,
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error deleting file: ${err.message}`,
          },
        ],
      };
    }
  },
};
