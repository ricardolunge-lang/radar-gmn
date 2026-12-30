import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { rodar } from "@/lib/robodia";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const h = (s: string) => createHash("sha256").update(s).digest();
/** Chamado pelo agendador do Vercel (vercel.json), que manda a CRON_SECRET. */
export async function GET(req: Request) {
  const s = process.env.CRON_SECRET;
  if (!s || !timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${s}`))) return NextResponse.json({ erro: "Acesso não permitido." }, { status: 401 });
  await rodar(true); return NextResponse.json({ ok: true });
}
