import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Prisma Compute runs the app from `.next/standalone`.
  output: 'standalone',

  // Without this, Turbopack walks up and finds ~/package-lock.json, then warns
  // and infers the wrong workspace root during the Compute build.
  turbopack: { root: import.meta.dirname },

  // The bundle is built here (macOS/arm64) but runs on Compute (Linux/x64).
  // Next resolves its native SWC binary dynamically, so file tracing cannot
  // see it — without this the deployed server tries to download the Linux
  // binary into a read-only filesystem and dies with EACCES on boot.
  outputFileTracingIncludes: {
    '/**': ['./node_modules/@next/swc-linux-x64-gnu/**'],
  },
}

export default nextConfig
