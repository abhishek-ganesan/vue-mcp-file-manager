import { z } from "zod";
import fs from "fs/promises";
import { parse, compileScript, compileTemplate } from "@vue/compiler-sfc";

export const parseVueTool = {
  schema: {
    path: z.string().describe("Path to the .vue file to analyze"),
  },

  handler: async ({ path }: { path: string }) => {
    try {
      const content = await fs.readFile(path, "utf-8");
      const sfc = parse(content);

      const descriptor = sfc.descriptor;

      const script = descriptor.script || descriptor.scriptSetup;
      const isScriptSetup = Boolean(descriptor.scriptSetup);

      let componentName = null;
      let props: string[] = [];
      let emits: string[] = [];
      let imports: string[] = [];
      let templateElements: string[] = [];

      /**
       * EXTRACT SCRIPT BEHAVIOR
       */
      if (script) {
        const scriptContent = script.content;

        // Imports
        imports = Array.from(scriptContent.matchAll(/import\s+.*?from\s+['"](.*?)['"]/g))
          .map((m) => m[1]);

        // Props
        const propsMatch = scriptContent.match(/defineProps\s*\(\s*{([\s\S]*?)}\s*\)/);
        if (propsMatch) {
          props = Array.from(propsMatch[1].matchAll(/(\w+)\s*:/g)).map((m) => m[1]);
        }

        // Emits
        const emitsMatch = scriptContent.match(/defineEmits\s*\(\s*\[(.*?)\]\s*\)/);
        if (emitsMatch) {
          emits = emitsMatch[1]
            .split(",")
            .map((e) => e.trim().replace(/['"]/g, ""));
        }

        // Component name (based on export default)
        const nameMatch = scriptContent.match(/name:\s*['"](.*?)['"]/);
        if (nameMatch) {
          componentName = nameMatch[1];
        }
      }

      /**
       * EXTRACT TEMPLATE BEHAVIOR
       */
      if (descriptor.template?.content) {
        const template = descriptor.template.content;

        // Extract top-level tags
        templateElements = Array.from(
          template.matchAll(/<([a-zA-Z0-9-_]+)/g)
        ).map((m) => m[1]);
      }

      const result = {
        path,
        componentName,
        isScriptSetup,
        props,
        emits,
        imports,
        templateElements,
      };

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
        structuredContent: result,
      };
    } catch (err: any) {
      return {
        content: [
          {
            type: "text",
            text: `Error parsing Vue file: ${err.message}`,
          },
        ],
      };
    }
  },
};
