import { Inter, Space_Grotesk } from "next/font/google";

// Font del sito, scaricati in fase di build e serviti dal nostro dominio (nessuna chiamata a Google dal browser).
export const inter = Inter({ subsets: ["latin"], variable: "--font-testo" });
export const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-titoli" });
export const classiFont = `${inter.variable} ${grotesk.variable}`;
