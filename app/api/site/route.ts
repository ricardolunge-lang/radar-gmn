import { NextResponse } from "next/server";
import { lerEndereco } from "@/lib/externo";
import { limite } from "@/lib/limite";
import { lerSite } from "@/lib/site";
import type { Perfil } from "@/lib/analise";
export const maxDuration = 60;
const txt = (x: unknown, n: number) => (typeof x === "string" ? x.slice(0, n).trim() : "");
/** Lê o site de uma empresa da lista e devolve o resumo. Não usa a chave do Google nem do Serper. */
export async function POST(req: Request) {
  const trava = limite(req, "site", 150, 300); if (trava) return trava;
  const c = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>, endereco = txt(c.endereco, 300);
  const perfil: Perfil = { id: "", nome: txt(c.nome, 200), categoria: txt(c.categoria, 100), tipo: "", endereco, ...lerEndereco(endereco), telefone: txt(c.tel, 40) || null, site: null, nota: null, avaliacoes: 0, fotos: null, temHorario: false, aberto: true, ultimaAvaliacao: null, mapsUrl: null, lat: null, lng: null };
  return NextResponse.json(await lerSite(txt(c.link, 1000), perfil));
}
