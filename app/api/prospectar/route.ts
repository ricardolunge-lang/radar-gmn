import { NextResponse } from "next/server";
import { ehDono } from "@/lib/dono";
import { chaveSerper, varrer as varrerSerper } from "@/lib/serper";
import { limite } from "@/lib/limite";
import { ACHADOS_DEMO, varrer } from "@/lib/lugar";
import { bairros, escolher, MODOS, QUANTOS, type Achado, type Modo, type Prospeccao } from "@/lib/prospectar";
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
    const serper = await chaveSerper().catch(() => ""), faltam = (x: Achado[]) => escolher(x, m, cidade, tem, nicho).lista.length < QUANTOS;
    const l = serper ? await varrerSerper(nicho.trim(), cidade.trim(), serper, (x) => bairros(x, cidade), faltam) : chave ? await varrer(nicho.trim(), cidade.trim(), chave, faltam) : ACHADOS_DEMO;
    const r: Prospeccao = { demo: !chave && !serper, modo: m, ...escolher(l, m, cidade, tem, l === ACHADOS_DEMO ? "" : nicho) }; // as empresas de demonstração não têm ramo
    return NextResponse.json(r);
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
