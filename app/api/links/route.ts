import { NextResponse } from "next/server";
import { ORIGENS, vazia, type Contagem } from "@/lib/cliques";
import { ehDono } from "@/lib/dono";
import { alterar, lerArq } from "@/lib/guarda";
import { mesmaOrigem } from "@/lib/limite";
const nao = () => NextResponse.json({ erro: "Entre com a senha." }, { status: 401 });
const falhou = (e: unknown) => { console.error("Links", e); return NextResponse.json({ erro: "Não consegui acessar os links. Tente de novo." }, { status: 502 }); };
export async function GET(req: Request) { if (!(await ehDono(req))) return nao(); try { return NextResponse.json((await lerArq<Contagem>("cliques.json", vazia())).dado, { headers: { "Cache-Control": "no-store" } }); } catch (e) { return falhou(e); } }
export async function POST(req: Request) {
  if (!mesmaOrigem(req) || !(await ehDono(req))) return nao();
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>, t = (x: unknown, m: number) => (typeof x === "string" ? x.trim().slice(0, m) : "");
  try {
    if (b.apagar) return NextResponse.json(await alterar<Contagem>("cliques.json", vazia(), (c) => { const { [String(b.apagar)]: _x, ...dias } = c.dias; return { ...c, links: c.links.filter((l) => l.cod !== b.apagar), dias }; }));
    const empresa = t(b.empresa, 200), origem = t(b.origem, 40), msg = t(b.msg, 500); let tel = t(b.tel, 40).replace(/\D/g, "").replace(/^0+/, "");
    if (tel.length === 10 || tel.length === 11) tel = `55${tel}`;
    if (!empresa || !(ORIGENS as readonly string[]).includes(origem) || tel.length < 12 || tel.length > 15) return NextResponse.json({ erro: "Preencha a empresa e o WhatsApp com DDD." }, { status: 400 });
    const cod = Array.from(crypto.getRandomValues(new Uint8Array(7)), (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
    return NextResponse.json(await alterar<Contagem>("cliques.json", vazia(), (c) => (c.links.length >= 500 ? null : { ...c, links: [...c.links, { cod, empresa, origem, tel, msg, criado: new Date().toISOString().slice(0, 10) }] })));
  } catch (e) { return falhou(e); }
}
