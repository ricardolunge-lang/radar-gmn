import { NextResponse } from "next/server";
import { COOKIE, ehDono, passe, senhaCerta } from "@/lib/dono";
import { limite } from "@/lib/limite";
export function GET(req: Request) { return NextResponse.json({ dono: ehDono(req) }); }
export async function POST(req: Request) {
  const trava = limite(req, "senha", 8, 40); if (trava) return trava;
  const { senha } = (await req.json().catch(() => ({}))) as { senha?: string };
  if (typeof senha !== "string" || !senhaCerta(senha)) return NextResponse.json({ erro: "Senha incorreta." }, { status: 401 });
  const r = NextResponse.json({ dono: true });
  r.cookies.set(COOKIE, passe(), { httpOnly: true, secure: Boolean(process.env.VERCEL), sameSite: "lax", path: "/", maxAge: 365 * 86400 });
  return r;
}
