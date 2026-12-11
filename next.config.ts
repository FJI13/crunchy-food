import type { NextConfig } from "next";

// En-têtes de sécurité (pentest). CSP volontairement sans nonce pour ne pas casser l'hydratation
// Next ni les styles en ligne ; script-src/style-src gardent 'unsafe-inline' (durcissement par nonce
// prévu au Lot H). Les autres directives (frame-ancestors, object-src, base-uri) sont sans risque.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://cdn.simpleicons.org",
  "font-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");

const ENTETES_SECURITE = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // N'expose pas la techno du serveur.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: ENTETES_SECURITE }];
  },
  // Photos des produits envoyées depuis l'administration (stockage Supabase).
  images: {
    remotePatterns: [new URL("https://pztgjvmlktbpjalniagc.supabase.co/storage/v1/object/public/produits/**")],
    // Réseau en NAT64 (adresses 64:ff9b::…) : Next les prend pour des IP privées et refuse l'image.
    // Réglage LOCAL uniquement (site/.env.local), jamais en production ; seul le domaine ci-dessus est autorisé.
    dangerouslyAllowLocalIP: process.env.IMAGES_AUTORISER_IP_LOCALE === "1",
  },
  experimental: {
    // Photo de produit : 5 Mo maximum (vérifié aussi par l'action et par le stockage).
    serverActions: { bodySizeLimit: "6mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
