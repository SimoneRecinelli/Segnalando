import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "../globals.css";
import { classiFont } from "../caratteri";

// Layout radice del backoffice: solo italiano, fuori dalle lingue del sito pubblico.
export const metadata: Metadata = {
  title: { default: "Backoffice", template: "%s · Backoffice Segnalando.it" },
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#29477F",
  width: "device-width",
  initialScale: 1,
};

export default function BackofficeLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={classiFont}>
      <body>
        <header className="testata">
          <div className="testata-interno">
            <Link href="/backoffice/cruscotto" className="logo">
              Segnalando<span>.it</span>
            </Link>
          </div>
        </header>
        <main className="contenuto">{children}</main>
      </body>
    </html>
  );
}
