import NextAuth from "next-auth";
import Resend from "next-auth/providers/resend";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  authAccounts,
  authSessions,
  authUsers,
  authVerificationTokens,
  utentiBackoffice,
} from "@/lib/schema";

// Login del backoffice con link magico via mail. Configurazione "pigra" (funzione) cosi' il database
// si apre solo quando serve, non durante la compilazione.
export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const db = getDb();
  return {
    adapter: DrizzleAdapter(db, {
      usersTable: authUsers,
      accountsTable: authAccounts,
      sessionsTable: authSessions,
      verificationTokensTable: authVerificationTokens,
    }),
    providers: [
      Resend({
        apiKey: process.env.RESEND_API_KEY,
        from: process.env.MAIL_FROM,
        maxAge: 15 * 60, // il link vale 15 minuti
      }),
    ],
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
    pages: {
      signIn: "/backoffice/accedi",
      verifyRequest: "/backoffice/controlla-la-mail",
      error: "/backoffice/accedi",
    },
    callbacks: {
      // Entra solo chi e' nella tabella utenti_backoffice. Vale sia alla richiesta del link
      // (cosi' agli altri indirizzi non parte nessuna mail) sia al ritorno dal link.
      async signIn({ user }) {
        const email = user.email?.toLowerCase();
        if (!email) return false;
        const [admin] = await db
          .select({ id: utentiBackoffice.id })
          .from(utentiBackoffice)
          .where(eq(utentiBackoffice.email, email))
          .limit(1);
        return Boolean(admin);
      },
    },
  };
});
