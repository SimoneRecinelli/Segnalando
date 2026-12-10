"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq, not } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { agenzie } from "@/lib/schema";
import { richiediAdmin } from "@/lib/admin";
import { UUID } from "@/lib/stati";

export async function creaAgenzia(formData: FormData) {
  await richiediAdmin();
  const nome = String(formData.get("nome") ?? "").trim();
  if (nome.length < 2 || nome.length > 120) redirect("/backoffice/agenzie?errore=Inserisci+il+nome+dell%27agenzia");

  await getDb()
    .insert(agenzie)
    .values({
      nome,
      referente: String(formData.get("referente") ?? "").trim().slice(0, 120) || null,
      email: String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 200) || null,
    });
  revalidatePath("/backoffice/agenzie");
  redirect("/backoffice/agenzie");
}

export async function attivaDisattiva(id: string) {
  await richiediAdmin();
  if (!UUID.test(id)) redirect("/backoffice/agenzie");
  await getDb().update(agenzie).set({ attiva: not(agenzie.attiva) }).where(eq(agenzie.id, id));
  revalidatePath("/backoffice/agenzie");
  redirect("/backoffice/agenzie");
}
