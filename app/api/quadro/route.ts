import { NextResponse } from "next/server";
import { ehDono } from "@/lib/dono";
import { Conflito, gravar, ler } from "@/lib/guarda";
import { quadroValido } from "@/lib/quadro";
import { mesmaOrigem } from "@/lib/limite";
const nao = () => NextResponse.json({ erro: "Entre com a senha." }, { status: 401 });
const falhou = (e: unknown) => { console.error("Quadro", e); return NextResponse.json({ erro: "Não consegui acessar o quadro. Tente de novo." }, { status: 502 }); };
export async function GET(req: Request) {
  if (!(await ehDono(req))) return nao();
  try { return NextResponse.json(await ler(), { headers: { "Cache-Control": "no-store" } }); } catch (e) { return falhou(e); }
}
export async function PUT(req: Request) {
  if (!mesmaOrigem(req) || !(await ehDono(req))) return nao();
  const txt = await req.text();
  if (txt.length > 3e6) return NextResponse.json({ erro: "O quadro ficou grande demais." }, { status: 413 });
  let c: { quadro?: unknown; versao?: string | null }; try { c = JSON.parse(txt); } catch { c = {}; }
  if (!quadroValido(c.quadro)) return NextResponse.json({ erro: "Quadro inválido." }, { status: 400 });
  try { return NextResponse.json({ versao: await gravar(c.quadro, c.versao ?? null) }); }
  catch (e) { return e instanceof Conflito ? NextResponse.json({ erro: "O quadro mudou em outro aparelho. Carreguei a versão mais nova." }, { status: 409 }) : falhou(e); }
}
