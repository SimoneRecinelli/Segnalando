import type { NextConfig } from "next";

const config: NextConfig = {
  async headers() {
    return [
      // Link privati (stato della segnalazione, scelta della password) e aree riservate, in tutte le lingue:
      // non devono finire in cache, nei referrer o nei motori di ricerca.
      ...["/stato/:path*", "/password/:path*", "/area/:path*", "/agenzia/:path*", "/agenzia"].flatMap((p) =>
        ["", "/:lingua(en|fr|de|es)"].map((prefisso) => ({
          source: `${prefisso}${p}`,
          headers: [
            { key: "Referrer-Policy", value: "no-referrer" },
            { key: "Cache-Control", value: "no-store" },
            { key: "X-Robots-Tag", value: "noindex" },
          ],
        })),
      ),
      {
        // Il service worker va sempre riletto dalla rete, cosi' gli aggiornamenti arrivano subito.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
