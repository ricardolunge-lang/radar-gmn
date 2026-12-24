import { after } from "next/server";
import { contar, robo, vazia, type Contagem, type LinkZap } from "@/lib/cliques";
import { alterar, lerArq } from "@/lib/guarda";
// Leva para o WhatsApp e conta o clique depois de responder. Não guarda IP nem dado de quem clicou.
let memoria: { em: number; links: LinkZap[] } | null = null;
const vistos = new Map<string, number>();
async function achar(cod: string) {
  if (!memoria || Date.now() - memoria.em > 300e3 || (!memoria.links.some((l) => l.cod === cod) && Date.now() - memoria.em > 5e3)) memoria = { em: Date.now(), links: (await lerArq<Contagem>("cliques.json", vazia())).dado.links };
  return memoria.links.find((l) => l.cod === cod);
}
const pagina = (t: string, s: number) => new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Link</title><p style="font:18px system-ui;padding:32px">${t}</p>`, { status: s, headers: { "Content-Type": "text/html; charset=utf-8" } });
export async function GET(req: Request, { params }: { params: Promise<{ cod: string }> }) {
  const { cod } = await params; if (!/^[a-z0-9]{7}$/.test(cod)) return pagina("Este link não existe.", 404);
  let l: LinkZap | undefined; try { l = await achar(cod); } catch (e) { console.error("Link", e); return pagina("Não consegui abrir agora. Tente de novo em instantes.", 503); }
  if (!l) return pagina("Este link não existe mais.", 404);
  const agora = Date.now(), quem = `${cod}|${req.headers.get("x-real-ip") ?? ""}`;
  for (const [k, t] of vistos) if (agora - t > 600e3) vistos.delete(k);
  // o mesmo aparelho clicando várias vezes em 10 minutos conta uma vez só
  if (!robo(req.headers.get("user-agent") ?? "") && !vistos.has(quem)) { vistos.set(quem, agora); after(() => alterar<Contagem>("cliques.json", vazia(), (c) => contar(c, cod, new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }))).catch((e) => console.error("Clique", e))); }
  return new Response(null, { status: 302, headers: { Location: `https://wa.me/${l.tel}${l.msg ? `?text=${encodeURIComponent(l.msg)}` : ""}`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
