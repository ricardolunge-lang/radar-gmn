import { NextResponse } from "next/server";
import { ehDono } from "@/lib/dono";
import { analisar as analisarSerper, chaveSerper } from "@/lib/serper";
import { limite } from "@/lib/limite";
import { ehRede, itensPerfil, type Resultado } from "@/lib/analise";
import { completar, idValido, lerExterno } from "@/lib/externo";
import { concorrentes, CONCORRENTES_DEMO, detalhes, PERFIL_DEMO } from "@/lib/lugar";
import { coletar, ErroSite, itemForaDoAr, itensSite, normalizarSite } from "@/lib/site";

export const maxDuration = 60;
export async function POST(req: Request) {
  const { id, site, externo } = (await req.json().catch(() => ({}))) as { id?: string; site?: string; externo?: unknown };
  const trava = externo ? limite(req, "extensao", 250, 500) : limite(req); if (trava) return trava;
  let ext = externo ? lerExterno(externo) : null; // veio da extensão: não usa a chave do Google
  if (!ext && (externo || !idValido(id))) return NextResponse.json({ erro: "Escolha uma empresa." }, { status: 400 });
  const chave = process.env.GOOGLE_PLACES_API_KEY;
  try {
    if (!ext) { const serper = await chaveSerper().catch(() => ""); if (serper && (await ehDono(req))) ext = await analisarSerper(id!, serper); }
    const perfil = ext ? ext.perfil : chave ? await detalhes(id!, chave) : PERFIL_DEMO;
    let alvo: string | null = null;
    if (typeof site === "string" && site.trim()) {
      try { alvo = normalizarSite(site); } catch { return NextResponse.json({ erro: "Endereço de site inválido." }, { status: 400 }); }
    } else if (perfil.site) alvo = perfil.site;
    let avisoSite: string | null = null;
    if (alvo && ehRede(alvo)) { alvo = null; avisoSite = "O link do perfil é de rede social, então não há site próprio para analisar."; }
    const [conc, col] = await Promise.all([
      ext ? { consulta: ext.consulta, lista: ext.concorrentes } : chave ? concorrentes(perfil, chave).catch(() => ({ consulta: null, lista: [] })) : { consulta: "Clínica de estética em Barra Velha", lista: CONCORRENTES_DEMO },
      alvo ? coletar(alvo).catch((e: Error) => e) : null,
    ]);
    const base = itensPerfil(perfil, conc.lista), itens = ext ? completar(base, ext.leitura, perfil) : base;
    if (col instanceof Error) {
      avisoSite = col instanceof ErroSite ? col.message : "Não consegui ler o site.";
      if (col instanceof ErroSite && col.foraDoAr) itens.push(itemForaDoAr(col.message));
    } else if (col) itens.push(...itensSite(col, perfil));
    const r: Resultado = { demo: !chave && !ext, perfil, siteAnalisado: alvo, avisoSite, itens: itens.filter((i) => i.status !== "conferir"), leitura: ext?.leitura, concorrentes: conc.lista, consulta: conc.consulta };
    return NextResponse.json(r);
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
