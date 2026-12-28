"use client";
import { useEffect, useState } from "react";
import { codificar } from "@/lib/link";
import { montarPrevia, type Origem } from "@/lib/previa";

/** Link que já sai pronto, para abrir em outra aba sem o navegador bloquear. */
export function BotaoPrevia({ de, className }: { de: Origem; className?: string }) {
  const [href, setHref] = useState(""), pacote = JSON.stringify(montarPrevia(de));
  useEffect(() => { let vale = true; codificar(JSON.parse(pacote)).then((h) => { if (vale) setHref(`/previa?ajustar#${h}`); }); return () => { vale = false; }; }, [pacote]);
  return <a className={className} href={href || undefined} target="_blank">Prévia do site</a>;
}
