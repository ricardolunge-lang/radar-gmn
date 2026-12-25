import { NextResponse } from "next/server";
import { COOKIE, criarSenha, ehDono, passe, senhaCerta } from "@/lib/dono";
import { limite } from "@/lib/limite";
export async function GET(req: Request) { return NextResponse.json({ dono: await ehDono(req) }); }
/** Cria a senha a partir do link de uso único e já libera este aparelho. */
export async function PUT(req: Request) {
  const trava = limite(req, "senha", 8, 40); if (trava) return trava;
  const { codigo, senha } = (await req.json().catch(() => ({}))) as { codigo?: string; senha?: string };
  if (typeof codigo !== "string" || codigo.length > 100 || typeof senha !== "string" || senha.trim().length < 8 || senha.length > 200) return NextResponse.json({ erro: "A senha precisa ter pelo menos 8 letras ou números." }, { status: 400 });
  try { const erro = await criarSenha(codigo, senha); if (erro) return NextResponse.json({ erro }, { status: 403 }); } catch (e) { console.error("Senha", e); return NextResponse.json({ erro: "Não consegui salvar a senha. Tente de novo." }, { status: 502 }); }
  return liberar();
}
export async function POST(req: Request) {
  const trava = limite(req, "senha", 8, 40); if (trava) return trava;
  const { senha } = (await req.json().catch(() => ({}))) as { senha?: string };
  if (typeof senha !== "string" || senha.length > 200 || !(await senhaCerta(senha))) return NextResponse.json({ erro: "Senha incorreta." }, { status: 401 });
  return liberar();
}
async function liberar() {
  const r = NextResponse.json({ dono: true });
  r.cookies.set(COOKIE, await passe(), { httpOnly: true, secure: Boolean(process.env.VERCEL), sameSite: "lax", path: "/", maxAge: 365 * 86400 });
  return r;
}
