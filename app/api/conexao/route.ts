import { NextResponse } from "next/server";
import { ehDono } from "@/lib/dono";
import { limite } from "@/lib/limite";
import { chaveSerper, ErroSerper, guardarChave, saldo, testar } from "@/lib/serper";
const nao = () => NextResponse.json({ erro: "Entre com a senha." }, { status: 401 });
const estado = async () => { const c = await chaveSerper(); return { ligado: Boolean(c), saldo: c ? await saldo(c) : null }; };
/** Diz se está ligado e quanto resta. A chave nunca sai do servidor. */
export async function GET(req: Request) { if (!(await ehDono(req))) return nao(); try { return NextResponse.json(await estado(), { headers: { "Cache-Control": "no-store" } }); } catch { return NextResponse.json({ erro: "Não consegui ver a conexão. Tente de novo." }, { status: 502 }); } }
export async function PUT(req: Request) {
  const trava = limite(req, "conexao", 10, 20); if (trava) return trava;
  if (!(await ehDono(req))) return nao();
  const { chave } = (await req.json().catch(() => ({}))) as { chave?: unknown }, c = typeof chave === "string" ? chave.trim() : null;
  if (c === null || (c && !/^[\w-]{20,120}$/.test(c))) return NextResponse.json({ erro: "Isso não parece a chave do Serper. Copie de novo, inteira." }, { status: 400 });
  try { if (c) await testar(c); await guardarChave(c); return NextResponse.json(await estado()); }
  catch (e) { if (!(e instanceof ErroSerper)) console.error("Conexão"); return NextResponse.json({ erro: e instanceof ErroSerper ? e.message.replace(" Confira na página Usar no celular.", " Copie de novo, inteira.") : "Não consegui salvar. Tente de novo." }, { status: 502 }); }
}
