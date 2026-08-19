import type { NextConfig } from 'next'

/**
 * Vercel builds on Linux and assembles its own output, so the two workarounds
 * below are scoped to the Prisma Compute path only. Applying them on Vercel
 * would ship a 92 MB SWC binary the platform already has and fight its build
 * output format for no benefit.
 */
const onVercel = !!process.env.VERCEL

const nextConfig: NextConfig = {
  // Without this, Turbopack walks up and finds ~/package-lock.json, then warns
  // and infers the wrong workspace root during the build.
  turbopack: { root: import.meta.dirname },

  ...(onVercel
    ? {}
    : {
        // Prisma Compute runs the app from `.next/standalone`.
        output: 'standalone' as const,

        // That bundle is built here (macOS/arm64) but runs on Compute
        // (Linux/x64). Next resolves its native SWC binary dynamically, so
        // file tracing cannot see it — without this the deployed server tries
        // to download the Linux binary into a read-only filesystem and dies
        // with EACCES on boot.
        outputFileTracingIncludes: {
          '/**': ['./node_modules/@next/swc-linux-x64-gnu/**'],
        },
      }),
}

export default nextConfig
