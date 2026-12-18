import type { Metadata } from "next";
import { TornaHome } from "@/app/torna-home";
import { redirect } from "next/navigation";
import { dizionario, isLingua, percorso, type Lingua } from "@/lib/i18n";
import { utenteCorrente } from "@/lib/portale";
import { FormAccesso } from "../moduli-account";
import { testiAccount } from "../testi-account";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).account.accedi, robots: { index: false, follow: true } };
}

export default async function Accedi({ params }: { params: Promise<{ lingua: string }> }) {
  const { lingua: l } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  // Chi e' gia' collegato va direttamente nella sua area.
  const utente = await utenteCorrente();
  if (utente) redirect(utente.ruolo === "agenzia" ? "/agenzia" : percorso(lingua, "/area"));

  return (
    <>
      <TornaHome lingua={lingua} />
      <h1>{dizionario(lingua).account.accedi}</h1>
      <FormAccesso lingua={lingua} testi={testiAccount(lingua)} />
    </>
  );
}
