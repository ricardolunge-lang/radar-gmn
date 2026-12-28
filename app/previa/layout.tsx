import type { ReactNode } from "react";
import { Barlow, Barlow_Condensed, Figtree, Marcellus, Onest, Young_Serif } from "next/font/google";
// o Next exige os valores escritos dentro de cada chamada
const marcellus = Marcellus({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-marcellus" });
const figtree = Figtree({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-figtree" });
const onest = Onest({ subsets: ["latin"], display: "swap", preload: false, variable: "--f-onest" });
const young = Young_Serif({ weight: "400", subsets: ["latin"], display: "swap", preload: false, variable: "--f-young" });
const condensada = Barlow_Condensed({ weight: ["600", "700"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-condensada" });
const barlow = Barlow({ weight: ["400", "500", "600"], subsets: ["latin"], display: "swap", preload: false, variable: "--f-barlow" });

/** É o que o WhatsApp mostra quando o cliente recebe o link. */
export const metadata = { title: "Prévia do seu novo site", description: "Veja como pode ficar o site da sua empresa.", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) {
  return <div className={[marcellus, figtree, onest, young, condensada, barlow].map((f) => f.variable).join(" ")}>{children}</div>;
}
