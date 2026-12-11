import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Crunchy Food",
    short_name: "Crunchy",
    description: "Commandez chez Crunchy Food, fast-food à Abidjan.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF8EC",
    theme_color: "#FFB800",
    lang: "fr",
    icons: [
      { src: "/marque/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/marque/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
