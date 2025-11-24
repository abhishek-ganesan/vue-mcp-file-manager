import path from "path";

export function resolveSafe(p: string) {
  return path.resolve(process.cwd(), p);
}
