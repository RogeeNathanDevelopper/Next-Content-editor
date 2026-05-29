import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs", "esm"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: [
    "react",
    "react-dom",
    "next",
    "@radix-ui/react-dialog",
    "@radix-ui/react-popover",
    "class-variance-authority",
    "clsx",
    "tailwind-merge",
  ],
});
