import { NextResponse } from "next/server";

export function risposta(stato: number, errore: string) {
  return NextResponse.json({ errore }, { status: stato });
}

// Su Vercel l'IP del client arriva in x-vercel-forwarded-for / x-forwarded-for.
export function ipDa(req: Request): string | undefined {
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    undefined
  );
}
