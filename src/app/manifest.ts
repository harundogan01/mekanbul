import type { MetadataRoute } from "next";

/** Web uygulaması manifesti: telefonda "Ana ekrana ekle" ile uygulama gibi açılır. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "mekanbul",
    short_name: "mekanbul",
    description: "Yakınındaki kafe, restoran ve çalışma alanlarını keşfet.",
    id: "/",
    // Dil yönlendirmesini proxy yapar (/ → /tr veya /en)
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafaf9",
    theme_color: "#e11d48",
    lang: "tr",
    categories: ["travel", "food", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
