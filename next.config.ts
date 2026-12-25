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
};

export default nextConfig;
