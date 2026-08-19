import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Without this, Turbopack walks up and finds ~/package-lock.json, then warns
  // and infers the wrong workspace root during the Compute build.
  turbopack: { root: import.meta.dirname },
}

export default nextConfig
