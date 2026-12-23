/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none';" },
      ],
    }];
  },
  // Lint failures must fail the build: a green deploy with broken lint is how
  // unused imports and stale `dark:` overrides survived this long.
  eslint: {
    ignoreDuringBuilds: false,
  },
  // Only feed cards ask the optimizer for smaller copies of uploaded photos
  // (see FeedCardPhoto); everything else uses the original file.
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/car-images/**' }],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
};

module.exports = nextConfig;
