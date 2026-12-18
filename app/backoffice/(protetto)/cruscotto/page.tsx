import type { Metadata } from "next";
import { PERIODI, calcolaAnalisi, type ChiavePeriodo } from "@/lib/analisi";
import { VistaCruscotto } from "./vista";

export const metadata: Metadata = { title: "Cruscotto" };

export default async function Cruscotto({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const { periodo } = await searchParams;
  const chiave: ChiavePeriodo = PERIODI.find(([k]) => k === periodo)?.[0] ?? "90";
  const a = await calcolaAnalisi(chiave);
  return <VistaCruscotto a={a} chiave={chiave} />;
}
