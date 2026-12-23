import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  // tsup injects `baseUrl` for the d.ts build, which TypeScript 6 flags as deprecated.
  dts: { compilerOptions: { ignoreDeprecations: "6.0" } },
  target: "es2018",
  sourcemap: false,
  clean: true,
  treeshake: true,
  splitting: false,
  minify: false,
});
