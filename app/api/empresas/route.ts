import { NextResponse } from "next/server";
import { semSenha } from "@/lib/acesso";
import { entender, PERFIL_DEMO, procurar } from "@/lib/lugar";

export async function POST(req: Request) {
  const trava = semSenha(); if (trava) return trava;
  const { busca } = (await req.json().catch(() => ({}))) as { busca?: string };
  if (typeof busca !== "string" || !busca.trim() || busca.length > 2000) return NextResponse.json({ erro: "Digite o nome da empresa e a cidade." }, { status: 400 });
  const chave = process.env.GOOGLE_PLACES_API_KEY;
  try {
    if (!chave) return NextResponse.json({ demo: true, empresas: [PERFIL_DEMO] });
    return NextResponse.json({ demo: false, empresas: await procurar(await entender(busca), chave) });
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
