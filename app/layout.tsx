import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-testo" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-titoli" });

export const metadata: Metadata = {
  title: { default: "Segnalando.it", template: "%s · Segnalando.it" },
  description: "Conosci un immobile in vendita? Segnalacelo: se la vendita si conclude, ricevi un compenso.",
  applicationName: "Segnalando.it",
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
        <footer className="piede">
          <Link href="/privacy">Informativa privacy</Link>
        </footer>
      </body>
    </html>
  );
}
