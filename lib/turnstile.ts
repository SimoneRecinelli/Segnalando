// Verifica lato server del token Cloudflare Turnstile, senza librerie aggiuntive.
export async function verificaTurnstile(token: string | undefined, ip?: string): Promise<boolean> {
  const segreto = process.env.TURNSTILE_SECRET_KEY;
  if (!segreto) throw new Error("TURNSTILE_SECRET_KEY mancante");
  if (!token) return false;

  const corpo = new URLSearchParams({ secret: segreto, response: token });
  if (ip) corpo.set("remoteip", ip);

  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: corpo,
  });
  if (!r.ok) return false;
  const esito = (await r.json()) as { success?: boolean };
  return esito.success === true;
}
