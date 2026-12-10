import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { utentiBackoffice } from "@/lib/schema";

// Da chiamare all'inizio di ogni pagina e di ogni server action del backoffice:
// le server action sono raggiungibili dall'esterno, quindi il controllo va fatto anche li'.
export async function richiediAdmin() {
  const sessione = await auth();
  const email = sessione?.user?.email?.toLowerCase();
  if (!email) redirect("/backoffice/accedi");

  const [admin] = await getDb()
    .select()
    .from(utentiBackoffice)
    .where(eq(utentiBackoffice.email, email))
    .limit(1);
  if (!admin) redirect("/backoffice/accedi");
  return admin;
}
