// src/tools/vue/updateVueProps.ts
import { z } from "zod";
import fs from "fs/promises";
import { parse, compileScript } from "@vue/compiler-sfc";
import { resolveSafe } from "../../utils/pathUtils.js";

/**
 * Tools input:
 * - path: path to .vue file
 * - action: "add" | "remove" | "modify"
 * - propName: string
 * - propDefinition: optional string for new/modified prop (e.g. "String", "{ type: Boolean, default: false }", "number")
 *
 * NOTE: propDefinition is a raw JavaScript fragment that will be injected into the props block.
 */

export const updateVuePropsTool = {
  schema: {
    path: z.string().describe("Path to the .vue file"),
    action: z
      .enum(["add", "remove", "modify"])
      .describe("Action to perform on the prop"),
    propName: z.string().describe("Property name"),
    // raw fragment (string) - small JS snippet that becomes the prop's value
    propDefinition: z
      .string()
      .optional()
      .describe("Prop definition fragment, e.g. '{ type: Boolean, default: false }' or 'String'"),
  },

  handler: async ({
    path,
    action,
    propName,
    propDefinition,
  }: {
    path: string;
    action: "add" | "remove" | "modify";
    propName: string;
    propDefinition?: string;
  }) => {
    const filePath = resolveSafe(path);

    try {
      const source = await fs.readFile(filePath, "utf-8");
      const parsed = parse(source);
      const descriptor = parsed.descriptor;

      // prefer script setup if present
      const hasScriptSetup = !!descriptor.scriptSetup;
      const scriptBlock = descriptor.script || descriptor.scriptSetup;

      // helper to write back file
      async function writeNewSource(newSource: string) {
        await fs.writeFile(filePath, newSource, "utf-8");
      }

      if (!scriptBlock) {
        // No script: we will add a <script setup> block with defineProps if action is add
        if (action === "add") {
          const newScript = `<script setup>\nconst props = defineProps({ ${propName}: ${propDefinition || "null"} })\n</script>\n\n`;
          const newSource = newScript + source;
          await writeNewSource(newSource);
          return {
            content: [
              {
                type: "text",
                text: `Added props block with ${propName} to ${path}`,
              },
            ],
            structuredContent: { path, action, propName, added: true },
          };
        } else {
          return {
            content: [{ type: "text", text: `No script block found in ${path}` }],
          };
        }
      }

      // If script exists, operate on it.
      // We'll handle two common cases:
      // 1) script setup with defineProps({...})
      // 2) options API with export default { props: {...} }

      const scriptContent = scriptBlock.content;
      let newScriptContent = scriptContent;
      let changed = false;

      // CASE A: script setup -> defineProps({...})
      const definePropsRegex = /defineProps\s*\(\s*{([\s\S]*?)}\s*\)/m;
      if (definePropsRegex.test(scriptContent)) {
        const match = scriptContent.match(definePropsRegex)!;
        const inside = match[1]; // inner object text
        // Build props map naive parse: split top-level keys by comma (won't handle nested braces perfectly, but works for most prop objects)
        // Safer approach would be to use a JS parser (acorn / recast); we'll keep this simple and conservative.
        const propsObjectStart = match.index!;
        const propsObjectEnd = propsObjectStart + match[0].length;

        // naive approach: adjust using string replace
        if (action === "add") {
          // avoid duplicate
          const already = new RegExp(`\\b${propName}\\b\\s*:`).test(inside);
          if (already) {
            return {
              content: [{ type: "text", text: `Prop ${propName} already exists in ${path}` }],
            };
          }
          // insert before closing brace
          const insertAt = propsObjectEnd - 1; // before ')'
          const addition = (inside.trim() ? `,\n  ${propName}: ${propDefinition || "null"}\n` : `\n  ${propName}: ${propDefinition || "null"}\n`);
          newScriptContent = scriptContent.slice(0, match.index!) + scriptContent.slice(match.index!, propsObjectEnd - 1).replace(/}\s*\)/, `${addition}})`) + scriptContent.slice(propsObjectEnd);
          changed = true;
        } else if (action === "remove") {
          // remove propName key using regex within object portion
          const propRegex = new RegExp(`\\b${propName}\\b\\s*:\\s*[^,}]+,?`, "m");
          if (!propRegex.test(inside)) {
            return { content: [{ type: "text", text: `Prop ${propName} not found in ${path}` }] };
          }
          const adjustedInside = inside.replace(propRegex, "");
          newScriptContent = scriptContent.slice(0, match.index!) + scriptContent.slice(match.index!, propsObjectEnd - 1).replace(inside, adjustedInside) + scriptContent.slice(propsObjectEnd);
          changed = true;
        } else if (action === "modify") {
          if (!propDefinition) {
            return { content: [{ type: "text", text: "propDefinition required for modify action" }] };
          }
          const propRegex = new RegExp(`(\\b${propName}\\b\\s*:\\s*)([^,}]+)`, "m");
          if (!propRegex.test(inside)) {
            return { content: [{ type: "text", text: `Prop ${propName} not found in ${path}` }] };
          }
          const adjustedInside = inside.replace(propRegex, `$1${propDefinition}`);
          newScriptContent = scriptContent.slice(0, match.index!) + scriptContent.slice(match.index!, propsObjectEnd - 1).replace(inside, adjustedInside) + scriptContent.slice(propsObjectEnd);
          changed = true;
        }
      } else {
        // CASE B: Options API - export default { props: {...} }
        const propsRegex = /props\s*:\s*{([\s\S]*?)}\s*(,|\n|\})/m;
        if (propsRegex.test(scriptContent)) {
          const match = scriptContent.match(propsRegex)!;
          const inside = match[1];

          if (action === "add") {
            const already = new RegExp(`\\b${propName}\\b\\s*:`).test(inside);
            if (already) {
              return { content: [{ type: "text", text: `Prop ${propName} already exists in ${path}` }] };
            }
            const addition = (inside.trim() ? `,\n    ${propName}: ${propDefinition || "null"}\n` : `\n    ${propName}: ${propDefinition || "null"}\n`);
            const updated = scriptContent.replace(propsRegex, (mAll) => {
              return mAll.replace(inside, inside + addition);
            });
            newScriptContent = updated;
            changed = true;
          } else if (action === "remove") {
            const propRegex = new RegExp(`\\b${propName}\\b\\s*:\\s*[^,}]+,?`, "m");
            if (!propRegex.test(inside)) {
              return { content: [{ type: "text", text: `Prop ${propName} not found in ${path}` }] };
            }
            const adjustedInside = inside.replace(propRegex, "");
            newScriptContent = scriptContent.replace(inside, adjustedInside);
            changed = true;
          } else if (action === "modify") {
            if (!propDefinition) {
              return { content: [{ type: "text", text: "propDefinition required for modify action" }] };
            }
            const propRegex = new RegExp(`(\\b${propName}\\b\\s*:\\s*)([^,}]+)`, "m");
            if (!propRegex.test(inside)) {
              return { content: [{ type: "text", text: `Prop ${propName} not found in ${path}` }] };
            }
            const adjustedInside = inside.replace(propRegex, `$1${propDefinition}`);
            newScriptContent = scriptContent.replace(inside, adjustedInside);
            changed = true;
          }
        } else {
          // no defineProps and no props object
          if (action === "add") {
            // naive insert into top-level script (append props object before export default)
            const exportDefaultIndex = scriptContent.lastIndexOf("export default");
            if (exportDefaultIndex === -1) {
              // append a new export default with props
              const newScript = `${scriptContent}\n\nexport default {\n  props: { ${propName}: ${propDefinition || "null"} }\n}\n`;
              newScriptContent = newScript;
              changed = true;
            } else {
              // insert props into export default object
              // this is fragile but works for many simple cases
              const insertionPoint = exportDefaultIndex + "export default".length;
              const updated = scriptContent.slice(0, insertionPoint) + scriptContent.slice(insertionPoint).replace(/{/, `{ props: { ${propName}: ${propDefinition || "null"} },`);
              newScriptContent = updated;
              changed = true;
            }
          } else {
            return { content: [{ type: "text", text: `No props block found in ${path}` }] };
          }
        }
      }

      if (!changed) {
        return { content: [{ type: "text", text: `No changes were made to ${path}` }] };
      }

      // Rebuild new SFC source: replace the script block content
      // We need to reconstruct the full SFC text — easiest: replace the first occurrence of scriptBlock.content inside the file.
      const fullSource = source;
      const targetScriptContent = scriptBlock.content;
      const replaced = fullSource.replace(targetScriptContent, newScriptContent);
      await fs.writeFile(filePath, replaced, "utf-8");

      // Return the updated props list by parsing again quickly
      const newParsed = parse(replaced);
      const newScriptBlock = newParsed.descriptor.script || newParsed.descriptor.scriptSetup;
      let newProps: string[] = [];
      if (newScriptBlock) {
        const nc = newScriptBlock.content;
        const propsMatch = nc.match(/defineProps\s*\(\s*{([\s\S]*?)}\s*\)/m) || nc.match(/props\s*:\s*{([\s\S]*?)}\s*(,|\n|\})/m);
        if (propsMatch) {
          const inside = propsMatch[1];
          newProps = Array.from(inside.matchAll(/(\w+)\s*:/g)).map((m) => m[1]);
        }
      }

      return {
        content: [
          {
            type: "text",
            text: `Updated props for ${path}. New props: ${newProps.join(", ")}`,
          },
        ],
        structuredContent: { path, action, propName, newProps },
      };
    } catch (err: any) {
      return {
        content: [{ type: "text", text: `Error updating props: ${err.message}` }],
      };
    }
  },
};
