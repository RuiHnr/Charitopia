import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // libSQL ships native bindings that break when bundled into the server build.
  serverExternalPackages: ["@libsql/client", "libsql"],
};

export default nextConfig;
