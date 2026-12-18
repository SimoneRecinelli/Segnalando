import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../globals.css";
import { classiFont } from "../caratteri";
import { RegistraServiceWorker } from "../registra-sw";
import { SelettoreLingua } from "../selettore-lingua";
import { MenuSito } from "../menu-sito";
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
            <div className="testata-azioni">
              <MenuSito
                lingua={lingua}
                etichettaMenu={t.nav.menu}
                accedi={t.account.accedi}
                voci={[
                  { href: "/come-funziona", etichetta: t.nav.comeFunziona },
                  { href: "/per-le-agenzie", etichetta: t.nav.perAgenzie },
                  { href: "/domande", etichetta: t.nav.domande },
                  { href: "/contatti", etichetta: t.nav.contatti },
                ]}
              />
              <Link href={percorso(lingua, "/accedi")} className="testata-accedi">
                <svg viewBox="0 0 24 24" className="icona" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
                </svg>
                {t.account.accedi}
              </Link>
              <SelettoreLingua lingua={lingua} etichetta={t.testata.lingua} />
            </div>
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
