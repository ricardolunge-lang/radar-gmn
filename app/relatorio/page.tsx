"use client";
import { useEffect, useState } from "react";
import { RelatorioCliente } from "@/componentes/cliente";
import { decodificar, type DadosCliente } from "@/lib/link";
import "@/componentes/analise.css";

export default function Relatorio() {
  const [d, setD] = useState<DadosCliente | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    const ler = () => { setErro(false); decodificar(location.hash.slice(1)).then((x) => { setD(x); document.title = `Análise ${x.nome}`; }).catch(() => setErro(true)); };
    ler(); window.addEventListener("hashchange", ler); return () => window.removeEventListener("hashchange", ler);
  }, []);
  return <main className="wrap analise publico">
    {erro && <p className="aviso">Este link está incompleto. Peça para quem enviou mandar de novo.</p>}
    {d && <><div className="baixar nao-imprime"><button type="button" onClick={() => window.print()}>Baixar em PDF</button></div><RelatorioCliente d={d} /></>}
  </main>;
}
