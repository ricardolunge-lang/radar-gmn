import type { ReactNode } from "react";
import { Anton, Archivo, Bricolage_Grotesque, Cormorant_Garamond, Figtree, Fraunces, Gloock, Hanken_Grotesk, Host_Grotesk, Instrument_Sans, Instrument_Serif, Jost, Newsreader, Onest, Syne } from "next/font/google";
// Sem preload: o navegador baixa só as letras do estilo que está na tela. O Next exige os valores escritos dentro de cada chamada.
const hanken = Hanken_Grotesk({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-hanken" });
const instrumento = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-instrumento" });
const cormorant = Cormorant_Garamond({ weight: ["400", "500"], style: ["normal", "italic"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-cormorant" });
const jost = Jost({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-jost" });
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", preload: false, variable: "--f-archivo" });
const host = Host_Grotesk({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-host" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-bricolage" });
const onest = Onest({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-onest" });
const fraunces = Fraunces({ style: ["normal", "italic"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-fraunces" });
const figtree = Figtree({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-figtree" });
const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-anton" });
const gloock = Gloock({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-gloock" });
const sans = Instrument_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-sans" });
const syne = Syne({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-syne" });
const newsreader = Newsreader({ style: ["normal", "italic"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-newsreader" });

/** É o que o WhatsApp mostra quando o cliente recebe o link. */
export const metadata = { title: "Prévia do seu novo site", description: "Veja como pode ficar o site da sua empresa.", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) {
  return <div className={[hanken, instrumento, cormorant, jost, archivo, host, bricolage, onest, fraunces, figtree, anton, gloock, sans, syne, newsreader].map((f) => f.variable).join(" ")}>{children}</div>;
}
