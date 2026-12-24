import { NextResponse } from "next/server";
// O app é público e usa a chave do Google do dono. Este freio segura abuso simples.
// Fica na memória de cada servidor, então não é garantia: o teto de verdade é a cota no Google Cloud.
const usos = new Map<string, number[]>();
const JANELA = 10 * 60e3;
export function mesmaOrigem(req: Request): boolean {
  const o = req.headers.get("origin");
  if (!o) return true;
  try { return new URL(o).host === req.headers.get("host"); } catch { return false; }
}
export function limite(req: Request, tipo = "busca", porPessoa = 20, total = 60) {
  if (!mesmaOrigem(req)) return NextResponse.json({ erro: "Acesso não permitido." }, { status: 403 });
  const agora = Date.now(), eu = `${tipo}|${req.headers.get("x-real-ip") ?? "local"}`;
  let soma = 0;
  for (const [k, v] of usos) { const r = v.filter((t) => agora - t < JANELA); if (r.length) usos.set(k, r); else usos.delete(k); if (k.startsWith(`${tipo}|`)) soma += r.length; }
  const meus = usos.get(eu) ?? [];
  if (meus.length >= porPessoa || soma >= total) return NextResponse.json({ erro: tipo === "senha" ? "Muitas tentativas. Espere 10 minutos." : "Muitas buscas seguidas. Espere uns minutos." }, { status: 429 });
  usos.set(eu, [...meus, agora]);
  return null;
}
