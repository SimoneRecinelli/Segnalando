import { NextResponse } from "next/server";

export function risposta(stato: number, errore: string) {
  return NextResponse.json({ errore }, { status: stato });
}

// Netlify espone l'IP del client in x-nf-client-connection-ip; in alternativa si usa x-forwarded-for.
export function ipDa(req: Request): string | undefined {
  return (
    req.headers.get("x-nf-client-connection-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    undefined
  );
}
