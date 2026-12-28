import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Denary Drill Capital Markets",
    short_name: "DDCM",
    description: "Your DDCM trading workspace.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f7f8fc",
    theme_color: "#1A1AFF",
    icons: [
      { src: "/icons/ddcm-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/ddcm-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
    ],
  };
}
