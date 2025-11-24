import { z } from "zod";
import fs from "fs/promises";
import path from "path";

export const renameFileTool = {
  schema: {
    filePath: z.string().describe("Full path of the file to rename"),
    newName: z.string().describe("New file name"),
  },

  handler: async ({ filePath, newName }: { filePath: string; newName: string }) => {
    try {
      const directory = path.dirname(filePath);
      const newPath = path.join(directory, newName);

      await fs.rename(filePath, newPath);

      return {
        content: [
          {
            type: "text",
            text: `Renamed file:\nFrom: ${filePath}\nTo:   ${newPath}`,
          },
        ],
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error renaming file: ${err.message}`,
          },
        ],
      };
    }
  },
};
