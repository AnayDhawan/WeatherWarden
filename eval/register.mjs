import { registerHooks } from "node:module";

// Only the existing offline-compatible TypeScript helpers use extensionless imports.
const root = new URL("../web/src/lib/data/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(root) && /^\.{1,2}\//.test(specifier) && !/\.[a-z]+$/i.test(specifier)) {
      return next(specifier + ".ts", context);
    }
    return next(specifier, context);
  },
});
