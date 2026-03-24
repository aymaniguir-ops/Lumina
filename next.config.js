/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { domains: ["lh3.googleusercontent.com"] },
  experimental: { serverComponentsExternalPackages: ["@prisma/client","prisma","jspdf"] },
}

module.exports = nextConfig
