/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  images: {
    domains: ['mandela-burger-assets.s3.eu-north-1.amazonaws.com', 'images.pexels.com'],
  },
};

export default nextConfig;