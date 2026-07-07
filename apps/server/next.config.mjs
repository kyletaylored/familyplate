/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  experimental: {
    // OTel's auto-instrumentation packages dynamically require optional
    // peer instrumentations (e.g. @opentelemetry/winston-transport) that
    // aren't installed — fine at runtime (they no-op), but webpack tries to
    // resolve them statically when bundled, producing build-time warnings.
    // Marking them external skips bundling and uses real Node `require`.
    serverComponentsExternalPackages: [
      "better-sqlite3",
      "@opentelemetry/sdk-node",
      "@opentelemetry/auto-instrumentations-node",
    ],
    instrumentationHook: true,
  },
};

export default nextConfig;
