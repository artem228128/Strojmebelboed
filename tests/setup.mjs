// Lets Node run the project's TypeScript as it is: "@/..." paths, imports without an extension, and
// the "server-only" marker.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const SRC = path.join(import.meta.dirname, "../src");
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    const base = spec.startsWith("@/") ? path.join(SRC, spec.slice(2)) : spec.startsWith(".") && ctx.parentURL?.startsWith("file:") ? path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec) : null;
    if (base && !path.extname(base).match(/^\.(ts|mjs|js|json)$/)) for (const f of [`${base}.ts`, `${base}/index.ts`]) if (existsSync(f)) return { url: pathToFileURL(f).href, format: "module-typescript", shortCircuit: true };
    return next(spec, ctx);
  },
});
