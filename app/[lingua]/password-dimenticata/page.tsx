import type { Metadata } from "next";
import { TornaHome } from "@/app/torna-home";
import { dizionario, isLingua, type Lingua } from "@/lib/i18n";
import { FormLink } from "../moduli-account";
import { testiAccount } from "../testi-account";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  return { title: dizionario(lingua).account.titoloDimenticata, robots: { index: false, follow: true } };
}

export default async function PasswordDimenticata({ params }: { params: Promise<{ lingua: string }> }) {
  const { lingua: l } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const t = dizionario(lingua).account;
  return (
    <>
      <TornaHome lingua={lingua} />
      <h1>{t.titoloDimenticata}</h1>
      <p>{t.testoDimenticata}</p>
      <FormLink lingua={lingua} testi={testiAccount(lingua)} scopo="reset" />
    </>
  );
}
