import { signOut } from "@/auth";
import { richiediAdmin } from "@/lib/admin";
import { MenuBackoffice } from "./menu";

export const dynamic = "force-dynamic";

export default async function Protetto({ children }: { children: React.ReactNode }) {
  await richiediAdmin();

  async function esci() {
    "use server";
    await signOut({ redirectTo: "/backoffice/accedi" });
  }

  return (
    <div className="backoffice">
      <nav className="barra" aria-label="Backoffice">
        <MenuBackoffice />
        <form action={esci} className="barra-esci">
          <button type="submit" className="link">
            Esci
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
