import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: { root: path.resolve('.') },
  allowedDevOrigins: ['10.246.210.144'],

};

export default nextConfig;