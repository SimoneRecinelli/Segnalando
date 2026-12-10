import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Segnalando.it",
    short_name: "Segnalando",
    description: "Segnala un immobile in vendita.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#29477f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
