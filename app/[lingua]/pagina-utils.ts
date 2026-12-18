import type { Metadata } from "next";
import { alternati, dizionario, isLingua, type Dizionario, type Lingua } from "@/lib/i18n";

// Metadati comuni delle pagine informative: titolo tradotto e versioni nelle altre lingue.
export async function metadatiPagina(
  params: Promise<{ lingua: string }>,
  percorsoPagina: string,
  titolo: (t: Dizionario) => string,
): Promise<Metadata> {
  const { lingua } = await params;
  const l = isLingua(lingua) ? lingua : "it";
  return { title: titolo(dizionario(l)), alternates: alternati(l, percorsoPagina) };
}

export async function linguaDa(params: Promise<{ lingua: string }>): Promise<Lingua> {
  const { lingua } = await params;
  return isLingua(lingua) ? lingua : "it";
}
