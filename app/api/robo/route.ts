import { NextResponse } from "next/server";
import { assinaturaValida, avisar, chavePublica, desligarAparelho, ligarAparelho, quantosAparelhos } from "@/lib/avisos";
import { ehDono } from "@/lib/dono";
import { alterar, ler } from "@/lib/guarda";
import { juntarLeads } from "@/lib/leads";
import { limite } from "@/lib/limite";
import type { Quadro } from "@/lib/quadro";
import { diaDe, foneDe, paraLead, restantes, trocarAlvos, type Robo, type RoboTela } from "@/lib/robo";
import { conhecidos, lerRobo, mudarRobo, rodar } from "@/lib/robodia";
import { chaveSerper } from "@/lib/serper";
export const maxDuration = 60;
const nao = () => NextResponse.json({ erro: "Entre com a senha." }, { status: 401 }), ruim = (erro: string) => NextResponse.json({ erro }, { status: 400 });
async function tela(r?: Robo): Promise<RoboTela> {
  const [x, chave, aparelhos, q] = await Promise.all([r ?? lerRobo(), chaveSerper(), quantosAparelhos(), ler()]), c = conhecidos(q.quadro);
  return { ligado: x.ligado, porDia: x.porDia, lista: x.lista, ultimo: x.ultimo, gasto: x.gasto.mes === diaDe().slice(0, 7) ? x.gasto : { mes: "", n: 0 }, rodando: Date.now() - x.rodando < 3 * 60e3, serper: Boolean(chave), aparelhos, alvos: x.alvos.map((v) => ({ nicho: v.nicho, cidade: v.cidade, faltam: restantes(v, x, c.ids, c.fones), fim: v.fim })) };
}
const responder = async (r?: Robo) => NextResponse.json(await tela(r), { headers: { "Cache-Control": "no-store" } });
const falhou = (e: unknown) => { console.error("Robô", e); return NextResponse.json({ erro: "Não consegui acessar o robô. Tente de novo." }, { status: 502 }); };
export async function GET(req: Request) { try { return (await ehDono(req)) ? await responder() : nao(); } catch (e) { return falhou(e); } }
const texto = (x: unknown): x is string => typeof x === "string" && x.trim().length > 1 && x.length <= 80;
export async function POST(req: Request) {
  const c = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const trava = c.acao === "rodar" ? limite(req, "robo", 6, 10) : limite(req, "robo-tela", 200, 300); if (trava) return trava;
  try {
    if (!(await ehDono(req))) return nao();
    switch (c.acao) {
      case "rodar": await rodar(false); return await responder();
      case "ajustar": {
        const l = Array.isArray(c.alvos) ? (c.alvos as { nicho?: unknown; cidade?: unknown }[]) : [], n = Number(c.porDia);
        if (!l.length || l.length > 20 || !l.every((v) => texto(v?.nicho) && texto(v?.cidade))) return ruim("Digite o nicho e a cidade.");
        if (![5, 10, 15, 20].includes(n) || typeof c.ligado !== "boolean") return ruim("Escolha quantas empresas por dia.");
        return await responder(await mudarRobo((r) => ({ ...r, ligado: c.ligado as boolean, porDia: n, alvos: trocarAlvos(r.alvos, l as { nicho: string; cidade: string }[]) })));
      }
      case "guardar": case "tirar": {
        const f = (await lerRobo()).lista.find((x) => x.id === c.id); if (!f) return await responder();
        // primeiro o funil, depois a lista: se algo falhar no meio, a empresa não se perde
        if (c.acao === "guardar") await alterar<Quadro>("quadro.json", { empresas: [] }, (q) => ({ ...q, leads: juntarLeads(q.leads ?? [], [paraLead(f)], diaDe()).map((l) => (l.id === f.id && c.abordado === true && l.etapa === "achado" ? { ...l, etapa: "abordado" as const } : l)) }));
        const fone = foneDe(f.tel);
        return await responder(await mudarRobo((r) => ({ ...r, lista: r.lista.filter((x) => x.id !== f.id), vistos: [...new Set([...r.vistos, f.id])], fones: fone ? [...new Set([...r.fones, fone])] : r.fones })));
      }
      case "chave": return NextResponse.json({ chave: await chavePublica() });
      case "avisar": if (!assinaturaValida(c.assinatura)) return ruim("Este navegador não aceitou o aviso. Tente pelo Chrome."); await ligarAparelho(c.assinatura); await avisar("Aviso ligado", "É assim que o robô vai chamar você quando a lista do dia sair."); return await responder();
      case "nao-avisar": if (typeof c.endpoint === "string") await desligarAparelho(c.endpoint); return await responder();
      default: return ruim("Pedido inválido.");
    }
  } catch (e) { return falhou(e); }
}
