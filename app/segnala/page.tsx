import type { Metadata } from "next";
import FormSegnalazione from "./form";

export const metadata: Metadata = { title: "Segnala un immobile" };

export default function Pagina() {
  return (
    <>
      <h1>Segnala un immobile</h1>
      <FormSegnalazione />
    </>
  );
}
