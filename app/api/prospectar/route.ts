import { NextResponse } from "next/server";
import { ehDono } from "@/lib/dono";
import { limite } from "@/lib/limite";
import { ACHADOS_DEMO, varrer } from "@/lib/lugar";
import { escolher, MODOS, QUANTOS, type Modo, type Prospeccao } from "@/lib/prospectar";
export const maxDuration = 60;
const texto = (x: unknown): x is string => typeof x === "string" && x.trim().length > 1 && x.length <= 80;
/** Só o dono usa: cada busca gasta de 1 a 7 chamadas da cota do Google. */
export async function POST(req: Request) {
  if (!(await ehDono(req))) return NextResponse.json({ erro: "Entre com a senha." }, { status: 401 });
  const trava = limite(req, "prospectar", 20, 40); if (trava) return trava;
  const { cidade, nicho, modo, jaTem } = (await req.json().catch(() => ({}))) as { cidade?: unknown; nicho?: unknown; modo?: unknown; jaTem?: unknown };
  if (!texto(cidade) || !texto(nicho) || typeof modo !== "string" || !Object.hasOwn(MODOS, modo)) return NextResponse.json({ erro: "Digite o nicho e a cidade." }, { status: 400 });
  const m = modo as Modo, tem = new Set(Array.isArray(jaTem) ? jaTem.filter((x): x is string => typeof x === "string") : []), chave = process.env.GOOGLE_PLACES_API_KEY;
  try {
    const l = chave ? await varrer(nicho.trim(), cidade.trim(), chave, (x) => escolher(x, m, cidade, tem).lista.length < QUANTOS) : ACHADOS_DEMO;
    const r: Prospeccao = { demo: !chave, modo: m, ...escolher(l, m, cidade, tem) };
    return NextResponse.json(r);
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
