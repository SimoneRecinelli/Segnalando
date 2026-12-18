import { dizionario, type Lingua } from "@/lib/i18n";

// Testi passati ai moduli dell'account (solo stringhe: i componenti del browser non ricevono funzioni).
export function testiAccount(lingua: Lingua) {
  const t = dizionario(lingua);
  return { account: t.account, errori: t.errori, antibotMancante: t.form.antibotMancante };
}
