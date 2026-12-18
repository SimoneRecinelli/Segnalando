import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../globals.css";
import { classiFont } from "../caratteri";
import { RegistraServiceWorker } from "../registra-sw";
import { SelettoreLingua } from "../selettore-lingua";
import { LINGUE, dizionario, isLingua, percorso } from "@/lib/i18n";

// Layout radice del sito pubblico: una versione per ciascuna lingua (/, /en, /fr, /de, /es).
export const dynamicParams = false;
export function generateStaticParams() {
  return LINGUE.map((lingua) => ({ lingua }));
}

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  const t = dizionario(lingua);
  return {
    metadataBase: new URL(process.env.SITE_URL || "https://segnalando.vercel.app"),
    title: { default: t.meta.titolo, template: `%s · ${t.meta.titolo}` },
    description: t.meta.descrizione,
    applicationName: "Segnalando.it",
    icons: {
      icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-192.png", sizes: "192x192" }],
      apple: "/apple-touch-icon.png",
    },
    appleWebApp: { capable: true, title: "Segnalando", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#29477F",
  width: "device-width",
  initialScale: 1,
};

export default async function LayoutPubblico({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lingua: string }>;
}) {
  const { lingua } = await params;
  if (!isLingua(lingua)) notFound();
  const t = dizionario(lingua);

  return (
    <html lang={lingua} className={classiFont}>
      <body>
        <header className="testata">
          <div className="testata-interno">
            <Link href={percorso(lingua, "/")} className="logo">
              Segnalando<span>.it</span>
            </Link>
            <SelettoreLingua lingua={lingua} etichetta={t.testata.lingua} />
          </div>
        </header>
        <main className="contenuto">{children}</main>
        <RegistraServiceWorker />
        <footer className="piede">
          <Link href={percorso(lingua, "/privacy")}>{t.piede.privacy}</Link>
        </footer>
      </body>
    </html>
  );
}
