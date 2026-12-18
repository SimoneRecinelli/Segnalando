import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { RegistraServiceWorker } from "./registra-sw";

const inter = Inter({ subsets: ["latin"], variable: "--font-testo" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-titoli" });

export const metadata: Metadata = {
  title: { default: "Segnalando.it", template: "%s · Segnalando.it" },
  description: "Conosci un immobile in vendita? Segnalacelo: se la vendita si conclude, ricevi un compenso.",
  applicationName: "Segnalando.it",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }],
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Segnalando", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#29477F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${inter.variable} ${grotesk.variable}`}>
      <body>
        <header className="testata">
          <div className="testata-interno">
            <Link href="/" className="logo">
              Segnalando<span>.it</span>
            </Link>
          </div>
        </header>
        <main className="contenuto">{children}</main>
        <RegistraServiceWorker />
        <footer className="piede">
          <Link href="/privacy">Informativa privacy</Link>
        </footer>
      </body>
    </html>
  );
}
