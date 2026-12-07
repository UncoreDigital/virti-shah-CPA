/** @type {import('next').NextConfig} */
const remotePatterns = [
  {
    protocol: "https",
    hostname: "**.supabase.co",
  },
];

if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
  try {
    const supabaseHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname;
    if (supabaseHost && !supabaseHost.endsWith(".supabase.co")) {
      remotePatterns.push({
        protocol: "https",
        hostname: supabaseHost,
      });
    }
  } catch {
    // Ignore invalid URL during config evaluation
  }
}

const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns,
  },
};

export default nextConfig;
