import { simples } from "./analise";
export type Demanda = { id: string; nicho: string; cidade: string; data: string; termos: [string, number][] };
export const NICHOS: Record<string, string[]> = {
  Dentista: ["dentista", "implante dentário", "aparelho ortodôntico", "clareamento dental", "canal dentário", "dentista infantil", "lente de contato dental", "dentista 24 horas"],
  Estética: ["clínica de estética", "botox", "limpeza de pele", "depilação a laser", "preenchimento labial", "harmonização facial", "massagem modeladora", "drenagem linfática"],
  Médico: ["médico", "clínica médica", "dermatologista", "ginecologista", "pediatra", "cardiologista", "ortopedista", "exame médico"],
  Restaurante: ["restaurante", "pizzaria", "hamburgueria", "comida japonesa", "marmita", "restaurante frutos do mar", "rodízio", "delivery de comida"],
  "Bar e pub": ["bar", "pub", "chopp", "música ao vivo", "petiscaria", "bar na praia"],
  "Pet e agropecuária": ["pet shop", "agropecuária", "banho e tosa", "veterinário", "ração", "clínica veterinária"],
  Vidraçaria: ["vidraçaria", "box para banheiro", "janela de alumínio", "fechamento de sacada", "porta de vidro", "espelho sob medida", "guarda-corpo de vidro"],
  Imobiliária: ["imobiliária", "casa à venda", "apartamento à venda", "aluguel de casa", "aluguel anual", "terreno à venda", "corretor de imóveis"],
  Advogado: ["advogado", "advogado trabalhista", "advogado previdenciário", "advogado de família", "inventário", "divórcio"],
  Salão: ["salão de beleza", "cabeleireiro", "barbearia", "manicure", "sobrancelha", "mechas", "progressiva"],
  Oficina: ["oficina mecânica", "auto elétrica", "troca de óleo", "alinhamento e balanceamento", "funilaria", "guincho", "borracharia"],
  Academia: ["academia", "personal trainer", "pilates", "crossfit", "musculação", "yoga"],
};
/** Monta os termos que um cliente digitaria. Até 150, que é o que vale conferir. */
export function gerarTermos(servicos: string[], cidade: string): string[] {
  const c = cidade.toLowerCase().trim(), l: string[] = [];
  const F = [(s: string) => s, (s: string) => `${s} ${c}`, (s: string) => `${s} em ${c}`, (s: string) => `${s} perto de mim`, (s: string) => `melhor ${s} ${c}`, (s: string) => `quanto custa ${s}`, (s: string) => `${s} preço`, (s: string) => `${s} aberto agora`, (s: string) => `${s} telefone`, (s: string) => `${s} whatsapp`];
  for (const f of F) for (const s of servicos.map((x) => x.toLowerCase().trim()).filter(Boolean)) l.push(f(s).trim());
  return [...new Set(l)].slice(0, 150);
}
/** "1.900", "1,9 mil", "100 – 1 mil" (faixa: fica o menor número, para não inflar). */
export function lerVolume(x: string): number | null {
  const s = simples(x).replace(/\u00a0/g, " ").trim().split(/\s*[–—-]\s*/)[0]; if (!/\d/.test(s)) return null;
  const mult = /mi\b|milh/.test(s) ? 1e6 : /mil|k/.test(s) ? 1e3 : 1, n = s.replace(/[^\d.,]/g, "");
  const v = mult > 1 ? Number(n.replace(",", ".")) : Number(n.replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(v) ? Math.round(v * mult) : null;
}
function celulas(l: string, sep: string): string[] {
  const o: string[] = []; let c = "", q = false;
  for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (ch === sep && !q) { o.push(c); c = ""; } else c += ch; }
  return [...o, c].map((x) => x.trim());
}
/** Lê o arquivo do Planejador de palavras-chave (português ou inglês) ou linhas coladas: termo e número. */
export function lerPlanilha(txt: string): [string, number][] {
  const linhas = txt.replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim()), m = new Map<string, number>();
  const cab = linhas.findIndex((l) => /palavra-chave|keyword/i.test(l) && /pesquisas mensais|monthly searches/i.test(l));
  if (cab >= 0) {
    const sep = linhas[cab].includes("\t") ? "\t" : linhas[cab].includes(";") ? ";" : ",", h = celulas(linhas[cab], sep).map(simples);
    const a = h.findIndex((x) => /^(palavra-chave|keyword)$/.test(x)), b = h.findIndex((x) => /(media de |avg\.? )?(pesquisas mensais|monthly searches)/.test(x));
    for (const l of linhas.slice(cab + 1)) { const c = celulas(l, sep), v = lerVolume(c[b] ?? ""); if (c[a] && v !== null) m.set(c[a].toLowerCase(), v); }
  } else for (const l of linhas) { const r = /^(.+?)[\t;,: ]+(\d[\d.,]*(?: ?mil)?(?: ?[–—-] ?\d[\d.,]*(?: ?mil)?)?)$/i.exec(l.trim()), v = r && lerVolume(r[2]); if (r && v !== null) m.set(r[1].trim().toLowerCase(), v as number); }
  return [...m].filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 300);
}
export const total = (d: { termos: [string, number][] }) => d.termos.reduce((s, x) => s + x[1], 0);
export const demandaValida = (x: unknown): x is Demanda => { const d = x as Demanda; return !!d && [d.id, d.nicho, d.cidade, d.data].every((s) => typeof s === "string" && s.length <= 200) && Array.isArray(d.termos) && d.termos.length <= 300 && d.termos.every((t) => Array.isArray(t) && typeof t[0] === "string" && Number.isFinite(t[1])); };
