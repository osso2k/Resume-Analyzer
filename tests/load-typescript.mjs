import { readFile } from "node:fs/promises";
import ts from "typescript";

// Load local TypeScript modules on the same Node versions as the app.
async function moduleUrl(path) {
  const source = await readFile(path, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  let code = outputText;
  for (const match of outputText.matchAll(/from ["'](\.\/[^"']+)["']/g)) {
    const dependency = await moduleUrl(new URL(match[1] + ".ts", path));
    code = code.replace(match[0], "from " + JSON.stringify(dependency));
  }
  return "data:text/javascript;base64," + Buffer.from(code).toString("base64");
}

export async function loadTypeScript(path) {
  return import(await moduleUrl(path));
}
