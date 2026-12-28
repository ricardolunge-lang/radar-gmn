import { NextResponse } from "next/server";
import { ehDono } from "@/lib/dono";
import { candidatos, chaveSerper, lista } from "@/lib/serper";
import { limite } from "@/lib/limite";
import { entender, PERFIL_DEMO, procurar, procurarVarias } from "@/lib/lugar";

export async function POST(req: Request) {
  const trava = limite(req); if (trava) return trava;
  const { busca } = (await req.json().catch(() => ({}))) as { busca?: string };
  if (typeof busca !== "string" || !busca.trim() || busca.length > 2000) return NextResponse.json({ erro: "Digite o nome da empresa e a cidade." }, { status: 400 });
  const chave = process.env.GOOGLE_PLACES_API_KEY;
  try {
    const serper = await chaveSerper().catch(() => ""), dono = await ehDono(req).catch(() => false);
    if (serper && dono) { const b = await entender(busca); return NextResponse.json({ demo: false, empresas: candidatos(await lista(serper, b.texto, b.lat !== undefined ? { lat: b.lat, lng: b.lng!, zoom: 17 } : undefined)) }); }
    if (!chave) return NextResponse.json({ demo: true, empresas: [PERFIL_DEMO] });
    const b = await entender(busca);
    return NextResponse.json({ demo: false, empresas: dono && b.lat === undefined ? await procurarVarias(b.texto, chave) : await procurar(b, chave) });
  } catch (e) { return NextResponse.json({ erro: (e as Error).message }, { status: 502 }); }
}
