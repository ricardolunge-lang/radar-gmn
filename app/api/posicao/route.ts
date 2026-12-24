import { NextResponse } from "next/server";
import { pontos, type Grade } from "@/lib/grade";
import { limite } from "@/lib/limite";
import { posicaoEm, posicaoDemo } from "@/lib/lugar";
export const maxDuration = 60;
export async function POST(req: Request) {
  const trava = limite(req, "posicao", 10, 30); if (trava) return trava;
  const { id, termo, lat, lng, espaco } = (await req.json().catch(() => ({}))) as { id?: string; termo?: string; lat?: number; lng?: number; espaco?: number };
  if (typeof id !== "string" || !/^[\w-]{3,300}$/.test(id) || typeof termo !== "string" || !termo.trim() || termo.length > 100 || typeof lat !== "number" || typeof lng !== "number" || Math.abs(lat) > 85 || Math.abs(lng) > 180 || ![0.5, 1, 2, 3].includes(espaco!)) return NextResponse.json({ erro: "Digite o que o cliente pesquisaria." }, { status: 400 });
  const chave = process.env.GOOGLE_PLACES_API_KEY, pts = pontos(lat, lng, espaco!), pos: number[] = Array(pts.length).fill(0);
  try {
    let n = 0;
    await Promise.all(Array.from({ length: 5 }, async () => { while (n < pts.length) { const i = n++; pos[i] = chave ? await posicaoEm(id, termo.trim(), pts[i], espaco!, chave) : posicaoDemo(i); } }));
    const g: Grade = { termo: termo.trim(), espaco: espaco!, pos, data: new Date().toISOString().slice(0, 10) };
    return NextResponse.json(g);
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
