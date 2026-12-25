import { ehRede, mediana, num, simples } from "./analise";
import type { LeadNovo } from "./leads";
export const MODOS = { site: "Sem site próprio", gmn: "Google Meu Negócio fraco" } as const;
export type Modo = keyof typeof MODOS;
export const QUANTOS = 20;
export type Achado = { id: string; nome: string; endereco: string; cidade: string; url: string; tel: string; link: string; nota: number | null; avaliacoes: number; fotos: number; horario: boolean; lat: number | null; lng: number | null };
export type Prospecto = LeadNovo & { endereco: string; falhas: string[]; gancho: string };
export type Prospeccao = { demo: boolean; modo: Modo; vistos: number; mediana: number; lista: Prospecto[] };

const limpo = (s: string) => simples(s).trim();
/** "Barra Velha - SC", "Barra Velha/SC" e "Barra Velha SC" viram "barra velha". */
export const soCidade = (s: string) => limpo(s.split(/[,/]|\s-\s/)[0].replace(/\s+[A-Z]{2}$/, ""));
/** Tira as empresas das cidades vizinhas. Se a pessoa digitou um bairro ou uma região, nada bate e a lista fica como veio. */
export function daCidade(l: Achado[], cidade: string): Achado[] {
  const c = soCidade(cidade);
  return l.some((a) => limpo(a.cidade) === c) ? l.filter((a) => !a.cidade || limpo(a.cidade) === c) : l;
}

type Ponto = [peso: number, falha: string, gancho: string];
/** Sem site, ou com um link que só leva para rede social ou WhatsApp. */
export function faltaSite(a: Achado): Ponto[] {
  if (!a.link) return [[1, "Não tem site no perfil", "o perfil não leva para um site"]];
  return ehRede(a.link) ? [[1, "O link do perfil leva para rede social ou WhatsApp, não para um site", "o link do perfil não leva para um site próprio"]] : [];
}
/** O que dá para ver de fraco no perfil pela busca do Google. A mediana é a das empresas do mesmo nicho na cidade. */
export function fraquezas(a: Achado, med: number): Ponto[] {
  const p: Ponto[] = [];
  if (a.avaliacoes === 0) p.push([4, "Nenhuma avaliação", "o perfil ainda não tem avaliações"]);
  else if (a.avaliacoes < 10 || a.avaliacoes < med / 2) p.push([a.avaliacoes < 10 ? 3 : 2, `${a.avaliacoes} ${a.avaliacoes === 1 ? "avaliação" : "avaliações"}${med > a.avaliacoes ? `, e metade das empresas do nicho tem ${med} ou mais` : ""}`, "os concorrentes têm mais avaliações"]);
  if (a.nota !== null && a.nota < 4.5) p.push([a.nota < 4 ? 3 : 2, `Nota ${num(a.nota)}`, "a nota pode subir"]);
  if (!a.horario) p.push([2, "Sem horário de funcionamento", "falta o horário de funcionamento"]);
  if (!a.tel) p.push([2, "Sem telefone", "falta o telefone"]);
  if (a.fotos < 5) p.push([a.fotos ? 1 : 3, a.fotos ? `Só ${a.fotos} ${a.fotos === 1 ? "foto" : "fotos"}` : "Nenhuma foto", "há poucas fotos"]);
  return p;
}
const soma = (p: Ponto[]) => p.reduce((s, x) => s + x[0], 0);
/** Escolhe os melhores para a busca pedida, sem repetir quem já está no funil. */
export function escolher(todos: Achado[], modo: Modo, cidade: string, jaTem: Set<string>): { vistos: number; mediana: number; lista: Prospecto[] } {
  const unicos = [...new Map(todos.map((a) => [a.id, a])).values()], base = daCidade(unicos, cidade), med = mediana(base.map((a) => a.avaliacoes)) ?? 0;
  const l = base.filter((a) => !jaTem.has(a.id)).map((a) => ({ a, p: modo === "site" ? faltaSite(a) : fraquezas(a, med) })).filter((x) => (modo === "site" ? x.p.length > 0 : soma(x.p) >= 2));
  // Quem tem telefone vem antes, porque dá para abordar. Sem site: mais avaliações primeiro, sinal de empresa com movimento. Perfil fraco: o mais fraco primeiro.
  l.sort((x, y) => Number(Boolean(y.a.tel)) - Number(Boolean(x.a.tel)) || (modo === "gmn" ? soma(y.p) - soma(x.p) : 0) || y.a.avaliacoes - x.a.avaliacoes);
  return { vistos: base.length, mediana: med, lista: l.slice(0, QUANTOS).map(({ a, p }) => {
    const o = [...p].sort((x, y) => y[0] - x[0]);
    return { id: a.id, nome: a.nome.slice(0, 200), nicho: "", url: a.url, tel: a.tel, nota: a.nota, avaliacoes: a.avaliacoes, site: faltaSite(a).length === 0, endereco: a.endereco, falhas: o.map((x) => x[1]), gancho: o.slice(0, 2).map((x) => x[2]).join(" e ") };
  }) };
}
type Quadra = { low: { latitude: number; longitude: number }; high: { latitude: number; longitude: number } };
/** Divide a área das empresas achadas em quatro, para passar do teto de 60 resultados por busca do Google. */
export function quadrantes(l: Achado[]): Quadra[] {
  const p = l.filter((a) => a.lat !== null && a.lng !== null); if (p.length < 2) return [];
  const la = p.map((a) => a.lat!), ln = p.map((a) => a.lng!), s = Math.min(...la), n = Math.max(...la), o = Math.min(...ln), e = Math.max(...ln), ml = (s + n) / 2, mn = (o + e) / 2;
  if (s === n || o === e) return [];
  return [[s, o, ml, mn], [s, mn, ml, e], [ml, o, n, mn], [ml, mn, n, e]].map(([a, b, c, d]) => ({ low: { latitude: a, longitude: b }, high: { latitude: c, longitude: d } }));
}
