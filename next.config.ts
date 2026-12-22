import type { NextConfig } from 'next';

// Na GitHub Pages strona leży pod /<nazwa-repo>, więc workflow podaje ścieżkę w PAGES_BASE_PATH
// i budujemy statyczny eksport. Lokalnie (npm run dev) i na Vercelu oba ustawienia są puste.
const basePath = process.env.PAGES_BASE_PATH || '';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // numer wersji do automatycznego odświeżania (lib/update.ts)
  env: { NEXT_PUBLIC_BUILD: process.env.GITHUB_SHA || '', NEXT_PUBLIC_BASE: basePath },
  ...(process.env.PAGES_BASE_PATH !== undefined ? { output: 'export', basePath, trailingSlash: true } : {}),
};

export default nextConfig;
