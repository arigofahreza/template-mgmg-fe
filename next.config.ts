import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',

  reactStrictMode: true,

  allowedDevOrigins: ['10.10.8.15'],

  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
}

export default nextConfig