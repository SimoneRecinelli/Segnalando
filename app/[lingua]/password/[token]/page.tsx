import type { Metadata } from "next";
import { TornaHome } from "@/app/torna-home";
import Link from "next/link";
import { dizionario, isLingua, percorso, type Lingua } from "@/lib/i18n";
import { leggiLinkPassword } from "@/lib/portale";
import { FormPassword } from "../../moduli-account";
import { testiAccount } from "../../testi-account";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).account.titoloPassword, robots: { index: false, follow: false } };
}

export default async function SceltaPassword({ params }: { params: Promise<{ lingua: string; token: string }> }) {
  const { lingua: l, token } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const t = dizionario(lingua).account;
  // Si controlla il link senza consumarlo: diventa inutilizzabile solo quando la password e' salvata.
  const link = await leggiLinkPassword(token);

  return (
    <>
      <TornaHome lingua={lingua} />
      <h1>{t.titoloPassword}</h1>
      {link ? (
        <FormPassword lingua={lingua} testi={testiAccount(lingua)} token={token} />
      ) : (
        <div className="scheda">
          <p className="avviso">{t.linkNonValido}</p>
          <Link href={percorso(lingua, "/password-dimenticata")} className="pulsante">
            {t.richiediNuovo}
          </Link>
        </div>
      )}
    </>
  );
}
