import { defineConfig } from "tsup";
import { readFile, writeFile } from "node:fs/promises";

// tsup/esbuild ne conserve pas la directive "use client" du bundle ; on la
// repose sur les SEULES entrées client (index), pas sur server/cli. Via
// onSuccess → relancé après CHAQUE build, y compris en `--watch` (sinon le
// watch régénère dist sans la directive et Next casse : "needs use client").
async function prependUseClient() {
  for (const file of ["dist/index.js", "dist/index.mjs"]) {
    const content = await readFile(file, "utf8");
    if (!content.startsWith('"use client"')) {
      await writeFile(file, '"use client";\n' + content, "utf8");
    }
  }
}

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "server/index": "src/server/index.ts",
    cli: "src/cli/index.ts",
  },
  format: ["cjs", "esm"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
  onSuccess: prependUseClient,
  external: [
    "react",
    "react-dom",
    "next",
    "@radix-ui/react-dialog",
    "@radix-ui/react-popover",
    "class-variance-authority",
    "clsx",
    "tailwind-merge",
    "isomorphic-dompurify",
    "pg",
  ],
});
