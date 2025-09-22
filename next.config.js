/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: __dirname,
  env: {
    PORT: process.env.PORT || '3000',
  },
  images: {
    remotePatterns: [
      {
        hostname: 'lh3.googleusercontent.com',
      },
      {
        hostname: 'avatars.githubusercontent.com',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/@vite/:path*',
        destination: '/404',
      },
    ];
  },
  webpack: (config, { dev }) => {
    if (dev) {
      // Suppress infrastructure logging in development
      config.infrastructureLogging = {
        level: 'error',
      };
    }
    return config;
  },
}

module.exports = nextConfig