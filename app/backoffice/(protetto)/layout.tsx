import Link from "next/link";
import { signOut } from "@/auth";
import { richiediAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function Protetto({ children }: { children: React.ReactNode }) {
  await richiediAdmin();

  async function esci() {
    "use server";
    await signOut({ redirectTo: "/backoffice/accedi" });
  }

  return (
    <>
      <nav className="barra" aria-label="Backoffice">
        <Link href="/backoffice">Segnalazioni</Link>
        <Link href="/backoffice/agenzie">Agenzie</Link>
        <form action={esci}>
          <button type="submit" className="link">
            Esci
          </button>
        </form>
      </nav>
      {children}
    </>
  );
}
