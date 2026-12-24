import { NextResponse } from "next/server";
import { semSenha } from "@/lib/acesso";
import { ehRede, itensPerfil, type Resultado } from "@/lib/analise";
import { concorrentes, CONCORRENTES_DEMO, detalhes, PERFIL_DEMO } from "@/lib/lugar";
import { coletar, ErroSite, itemForaDoAr, itensSite, normalizarSite } from "@/lib/site";

export const maxDuration = 60;
export async function POST(req: Request) {
  const trava = semSenha(); if (trava) return trava;
  const { id, site } = (await req.json().catch(() => ({}))) as { id?: string; site?: string };
  if (typeof id !== "string" || !/^[\w-]{3,300}$/.test(id)) return NextResponse.json({ erro: "Escolha uma empresa." }, { status: 400 });
  const chave = process.env.GOOGLE_PLACES_API_KEY;
  try {
    const perfil = chave ? await detalhes(id, chave) : PERFIL_DEMO;
    let alvo: string | null = null;
    if (typeof site === "string" && site.trim()) {
      try { alvo = normalizarSite(site); } catch { return NextResponse.json({ erro: "Endereço de site inválido." }, { status: 400 }); }
    } else if (perfil.site) alvo = perfil.site;
    let avisoSite: string | null = null;
    if (alvo && ehRede(alvo)) { alvo = null; avisoSite = "O link do perfil é de rede social, então não há site próprio para analisar."; }
    const [conc, col] = await Promise.all([
      chave ? concorrentes(perfil, chave).catch(() => ({ consulta: null, lista: [] })) : { consulta: "Clínica de estética em Barra Velha", lista: CONCORRENTES_DEMO },
      alvo ? coletar(alvo).catch((e: Error) => e) : null,
    ]);
    const itens = itensPerfil(perfil, conc.lista);
    if (col instanceof Error) {
      avisoSite = col instanceof ErroSite ? col.message : "Não consegui ler o site.";
      if (col instanceof ErroSite && col.foraDoAr) itens.push(itemForaDoAr(col.message));
    } else if (col) itens.push(...itensSite(col, perfil));
    const r: Resultado = { demo: !chave, perfil, siteAnalisado: alvo, avisoSite, itens, concorrentes: conc.lista, consulta: conc.consulta };
    return NextResponse.json(r);
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
