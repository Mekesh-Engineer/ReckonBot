import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async rewrites() {
    if (process.env.EXTERNAL_BACKEND_URL) {
      return [
        {
          source: '/api/bot1/:path*',
          destination: `${process.env.EXTERNAL_BACKEND_URL}/api/bot1/:path*`,
        },
      ];
    }
    return [];
  },
};

export default nextConfig;
