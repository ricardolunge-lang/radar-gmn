import { NextResponse } from "next/server";
// O app é público e usa a chave do Google do dono. Este freio segura abuso simples.
// Fica na memória de cada servidor, então não é garantia: o teto de verdade é a cota no Google Cloud.
const usos = new Map<string, number[]>();
const JANELA = 10 * 60e3, POR_PESSOA = 20, TOTAL = 60;
export function limite(req: Request, agora = Date.now()) {
  const origem = req.headers.get("origin");
  if (origem && origem !== "null" && new URL(origem).host !== req.headers.get("host")) return NextResponse.json({ erro: "Acesso não permitido." }, { status: 403 });
  const ip = req.headers.get("x-real-ip") ?? "local";
  let total = 0;
  for (const [k, v] of usos) { const r = v.filter((t) => agora - t < JANELA); if (r.length) usos.set(k, r); else usos.delete(k); total += r.length; }
  const meus = usos.get(ip) ?? [];
  if (meus.length >= POR_PESSOA || total >= TOTAL) return NextResponse.json({ erro: "Muitas buscas seguidas. Espere uns minutos." }, { status: 429 });
  usos.set(ip, [...meus, agora]);
  return null;
}
