/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // upload d'affiche depuis l'admin (formulaire avec fichier)
    serverActions: { bodySizeLimit: "4mb" },
  },
};
export default nextConfig;
