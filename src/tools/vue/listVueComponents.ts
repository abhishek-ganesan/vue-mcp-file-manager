import fg from "fast-glob";
import { z } from "zod";
import { resolveSafe } from "../../utils/pathUtils.js";

export function registerListVueComponents(server) {
  server.tool(
    "list_vue_components",
    "List all .vue components in project",
    {
      directory: z.string().default("."),
    },
    async ({ directory }) => {
      const root = resolveSafe(directory);

      const files = await fg("**/*.vue", {
        cwd: root,
        absolute: false,
      });

      return {
        content: [
          {
            type: "text",
            text: files.length
              ? `Found ${files.length} Vue components:\n${files.join("\n")}`
              : "No Vue components found.",
          },
        ],
      };
    }
  );
}
