import type { Metadata } from "next";
import { TornaHome } from "@/app/torna-home";
import FormSegnalazione from "./form";
import { alternati, dizionario, isLingua, type Lingua } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lingua: string }> }): Promise<Metadata> {
  const { lingua } = await params;
  const l = isLingua(lingua) ? lingua : "it";
  return { title: dizionario(l).form.titolo, alternates: alternati(l, "/segnala") };
}

export default async function Pagina({ params }: { params: Promise<{ lingua: string }> }) {
  const { lingua: l } = await params;
  const lingua = (isLingua(l) ? l : "it") as Lingua;
  const t = dizionario(lingua);
  return (
    <>
      <TornaHome lingua={lingua} />
      <h1>{t.form.titolo}</h1>
      <FormSegnalazione lingua={lingua} t={t.form} errori={t.errori} />
    </>
  );
}
