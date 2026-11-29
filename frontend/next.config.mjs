import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: { root: path.resolve('.') },
  allowedDevOrigins: ['10.103.216.144'],

};

export default nextConfig;