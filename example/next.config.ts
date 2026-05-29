import type { NextConfig } from "next";
import { fileURLToPath } from "url";
import { dirname } from "path";

const nextConfig: NextConfig = {
  // Transpile the local package so Next.js processes its JSX/TSX
  transpilePackages: ["content-editor-next"],
  // Pin the workspace root to this app (avoids Next picking up a parent lockfile)
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
};

export default nextConfig;
