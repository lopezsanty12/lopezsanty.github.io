import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Allow next/image to serve optimized images from both
    // local public/ paths and S3 presigned URLs (any hostname).
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? '',
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
  },
};

export default nextConfig;
