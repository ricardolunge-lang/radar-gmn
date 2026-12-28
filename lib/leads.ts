export const ETAPAS = { achado: "Achados", abordado: "Abordados", conversa: "Conversando", proposta: "Proposta", cliente: "Clientes", nao: "Não quis" } as const;
export type Etapa = keyof typeof ETAPAS;
export type Lead = { id: string; nome: string; nicho: string; url: string; tel: string; nota: number | null; avaliacoes: number; site: boolean | null; etapa: Etapa; prox: string; obs: string; criado: string; score?: number; falhas?: string[]; gancho?: string; lido?: string; endereco?: string; categoria?: string };
export type LeadNovo = Pick<Lead, "id" | "nome" | "nicho" | "url" | "tel" | "nota" | "avaliacoes" | "site"> & Partial<Pick<Lead, "falhas" | "gancho" | "endereco" | "categoria">>;
/** Quanto mais o perfil precisa de ajuda, mais alto fica na lista. */
export function chance(l: LeadNovo): { pontos: number; motivos: string[] } {
  const m: [number, string][] = [];
  if (l.site === false) m.push([3, "sem site"]);
  if (l.avaliacoes < 20) m.push([3, l.avaliacoes === 0 ? "sem avaliações" : "poucas avaliações"]); else if (l.avaliacoes < 50) m.push([1, "menos de 50 avaliações"]);
  if (l.nota !== null && l.nota < 4.5) m.push([l.nota < 4 ? 2 : 1, "nota abaixo de 4,5"]);
  return { pontos: m.reduce((s, x) => s + x[0], 0), motivos: m.map((x) => x[1]) };
}
/** Junta sem repetir empresa e sem mexer na etapa e nas anotações de quem já está no funil. */
export function juntarLeads(atuais: Lead[], novos: LeadNovo[], hoje: string): Lead[] {
  const l = [...atuais];
  for (const n of novos) {
    const i = l.findIndex((x) => x.id === n.id);
    if (i < 0) l.push({ ...n, etapa: "achado", prox: "", obs: "", criado: hoje });
    else l[i] = { ...l[i], nota: n.nota, avaliacoes: n.avaliacoes, site: n.site ?? l[i].site, tel: n.tel || l[i].tel, nicho: l[i].nicho || n.nicho, ...(n.endereco ? { endereco: n.endereco } : {}), ...(n.categoria ? { categoria: n.categoria } : {}) };
  }
  return l;
}
const s = (x: unknown, m: number) => typeof x === "string" && x.length <= m;
export const urlMaps = (x: unknown) => { try { const u = new URL(String(x)); return u.protocol === "https:" && /^(www\.|maps\.)?google\.com(\.br)?$/.test(u.hostname) ? u.href : ""; } catch { return ""; } };
export function leadValido(x: unknown): x is Lead {
  const l = x as Lead;
  return !!l && s(l.id, 300) && s(l.nome, 200) && s(l.nicho, 120) && s(l.url, 2000) && (l.url === "" || urlMaps(l.url) !== "") && s(l.tel, 40) && (l.nota === null || typeof l.nota === "number") && typeof l.avaliacoes === "number" && l.etapa in ETAPAS && s(l.prox, 10) && s(l.obs, 4000) && s(l.criado, 10) && (l.score === undefined || (typeof l.score === "number" && l.score >= 0 && l.score <= 100)) && (l.falhas === undefined || (Array.isArray(l.falhas) && l.falhas.length <= 8 && l.falhas.every((f) => s(f, 200)))) && (l.gancho === undefined || s(l.gancho, 300)) && (l.lido === undefined || s(l.lido, 10)) && (l.endereco === undefined || s(l.endereco, 300)) && (l.categoria === undefined || s(l.categoria, 100));
}
/** Frases curtas para abrir a conversa com um problema real do perfil. */
const GANCHO: [string, string][] = [["negativas", "tem uma crítica de cliente sem resposta"], ["dono", "o perfil ainda aparece sem dono confirmado"], ["respostas", "várias avaliações estão sem resposta"], ["horario", "falta o horário de funcionamento"], ["telefone", "falta o telefone"], ["site-perfil", "o perfil não leva para um site"], ["postagens", "não há postagens recentes"], ["servicos", "faltam serviços cadastrados"], ["descricao", "a apresentação da empresa pode melhorar"], ["ritmo", "chegam poucas avaliações novas"], ["qtd-avaliacoes", "os concorrentes têm mais avaliações"], ["fotos-conc", "os concorrentes mostram mais fotos"], ["fotos", "há poucas fotos"]];
export function ganchoDe(itens: { id: string; status: string }[]): string {
  const r = GANCHO.filter(([id]) => itens.some((i) => i.id === id && i.status === "ruim")).slice(0, 2).map((g) => g[1]); return r.join(" e ");
}
export const abordagem = (nome: string, gancho?: string) => `Oi, tudo bem? Sou o Ricardo, da Braza Labz, aqui de Barra Velha. Vi o perfil da ${nome} no Google e notei ${gancho ? `que ${gancho}` : "alguns pontos simples que dá para melhorar"}. Montei uma análise, sem compromisso. Posso te mandar?`;
export function linkZap(tel: string, texto: string) {
  const d = tel.replace(/\D/g, "").replace(/^0+/, ""), n = d.length === 10 || d.length === 11 ? `55${d}` : d.length > 11 ? d : "";
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}
