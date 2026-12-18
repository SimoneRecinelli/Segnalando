import { signIn } from "@/auth";

export const dynamic = "force-dynamic";

export default async function Accedi({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  async function accedi(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    await signIn("resend", { email, redirectTo: "/backoffice/cruscotto" });
  }

  return (
    <>
      <h1>Accesso backoffice</h1>
      {error && (
        <p className="errore" role="alert">
          Accesso non riuscito. Controlla l&apos;indirizzo o richiedi un nuovo link.
        </p>
      )}
      <form action={accedi}>
        <div className="campo">
          <label htmlFor="email">La tua mail</label>
          <input id="email" name="email" type="email" required autoComplete="email" />
          <span className="aiuto">Se l&apos;indirizzo è abilitato, ti arriva un link di accesso.</span>
        </div>
        <button type="submit" className="pulsante">
          Invia il link
        </button>
      </form>
    </>
  );
}
