/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@nu/shared'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'picsum.photos' },
    ],
  },
};

export default nextConfig;

