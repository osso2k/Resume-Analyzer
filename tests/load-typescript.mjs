import { readFile } from "node:fs/promises";
import ts from "typescript";

// Load dependency-free TypeScript modules on the same Node versions as the app.
export async function loadTypeScript(path) {
  const source = await readFile(path, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
}
