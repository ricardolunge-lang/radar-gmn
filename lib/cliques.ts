export const ORIGENS = ["Site", "Perfil no Google", "Instagram", "Postagem", "Outro"] as const;
export type LinkZap = { cod: string; empresa: string; origem: string; tel: string; msg: string; criado: string };
export type Contagem = { links: LinkZap[]; dias: Record<string, Record<string, number>>; mes: Record<string, number> }; // dias[cod][AAAA-MM-DD]
export const TETO = 600; // cliques gravados por mês: cada um gasta uma gravação do espaço grátis (2.000 no total)
export const vazia = (): Contagem => ({ links: [], dias: {}, mes: {} });
export const robo = (ua: string) => !ua || /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|monitor|google-|mediapartners/i.test(ua);
export function contar(c: Contagem, cod: string, dia: string): Contagem | null {
  const m = dia.slice(0, 7), n = c.mes[m] ?? 0; if (n >= TETO || !c.links.some((l) => l.cod === cod)) return null;
  const d = c.dias[cod] ?? {}; return { ...c, mes: { ...c.mes, [m]: n + 1 }, dias: { ...c.dias, [cod]: { ...d, [dia]: (d[dia] ?? 0) + 1 } } };
}
export function resumoMes(c: Contagem, empresa: string, mes: string) {
  const links = c.links.filter((l) => l.empresa === empresa), porDia: Record<string, number> = {}, porOrigem: Record<string, number> = {}; let total = 0;
  for (const l of links) for (const [d, n] of Object.entries(c.dias[l.cod] ?? {})) if (d.startsWith(mes)) { porDia[d] = (porDia[d] ?? 0) + n; porOrigem[l.origem] = (porOrigem[l.origem] ?? 0) + n; total += n; }
  return { total, porDia, porOrigem };
}
export const mesAntes = (m: string) => { const [a, b] = m.split("-").map(Number); return b === 1 ? `${a - 1}-12` : `${a}-${String(b - 1).padStart(2, "0")}`; };
