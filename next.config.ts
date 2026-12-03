import type { NextConfig } from "next";

// Chart images are served by the backend. Next's image optimizer only fetches from
// hosts listed here — so the list follows NEXT_PUBLIC_API_URL instead of being typed
// in by hand (a backend on another host or port used to crash every chart with
// "hostname is not configured").
const PRODUCTION_BACKEND = 'koblich-chronicles-be-production.up.railway.app'
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

const backendHosts = new Set([PRODUCTION_BACKEND])
// NEXT_PUBLIC_MEDIA_ORIGIN: images loaded from another host than the API (see lib/charts/chart-image-url.ts)
for (const value of [process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_MEDIA_ORIGIN]) {
  try {
    const { hostname } = new URL(value ?? '')
    if (!LOCAL_HOSTS.has(hostname)) backendHosts.add(hostname)
  } catch {
    // no or malformed URL — the production backend is enough
  }
}

// Hosts whose images go through the optimizer. Anything else (a local backend
// included) is shown as it is — see components/ui/remote-image.tsx.
const optimizedImageHosts = [...backendHosts, 'via.placeholder.com']

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Reduce production bundle size — no source maps for end users
  productionBrowserSourceMaps: false,
  env: {
    NEXT_PUBLIC_IMAGE_HOSTS: optimizedImageHosts.join(','),
  },
  images: {
    remotePatterns: [
      // Local backend, on whatever port it runs
      ...[...LOCAL_HOSTS].map((hostname) => ({
        protocol: 'http' as const,
        hostname,
        pathname: '/api/media/**',
      })),
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
      },
      ...[...backendHosts].map((hostname) => ({
        protocol: 'https' as const,
        hostname,
        pathname: '/api/media/**',
      })),
    ],
  },
  experimental: {
    // Tree-shake large packages — only import what's actually used
    optimizePackageImports: [
      'lucide-react',
      'recharts',
      'date-fns',
      '@radix-ui/react-icons',
      'framer-motion',
    ],
  },
};

export default nextConfig;
