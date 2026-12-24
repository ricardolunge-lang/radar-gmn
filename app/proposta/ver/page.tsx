"use client";
import { useEffect, useState } from "react";
import { DocProposta } from "@/componentes/proposta";
import { abrirPacote } from "@/lib/link";
import { propostaValida, type Proposta } from "@/lib/proposta";
import "@/componentes/analise.css";
export default function Ver() {
  const [p, setP] = useState<Proposta | null>(null), [erro, setErro] = useState(false);
  useEffect(() => { abrirPacote(location.hash.slice(1)).then((x) => { if (!propostaValida(x)) throw new Error(); setP(x); document.title = `Proposta ${x.nome}`; }).catch(() => setErro(true)); }, []);
  return <main className="wrap analise publico">{erro && <p className="aviso">Este link está incompleto. Peça para quem enviou mandar de novo.</p>}{p && <><div className="baixar nao-imprime"><button type="button" onClick={() => window.print()}>Baixar em PDF</button></div><DocProposta p={p} /></>}</main>;
}
