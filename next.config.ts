import type { NextConfig } from 'next';

const backendUrl = process.env.API_BASE_URL ?? `http://localhost:${process.env.API_PORT ?? '4000'}`;

const config: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${backendUrl}/api/:path*` }];
  },
};

export default config;
