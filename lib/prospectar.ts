import { ehRede, mediana, num, simples, type Candidato } from "./analise";
import { lerEndereco } from "./externo";
import type { LeadNovo } from "./leads";
import type { Lida } from "./ponte";
import { doRamo, soRamo } from "./termos";
export const MODOS = { site: "Sem site próprio", gmn: "Google Meu Negócio fraco" } as const;
export type Modo = keyof typeof MODOS;
export const QUANTOS = 20;
export type Achado = { id: string; nome: string; endereco: string; cidade: string; url: string; tel: string; link: string; nota: number | null; avaliacoes: number; fotos: number | null; horario: boolean; lat: number | null; lng: number | null; categoria?: string; categorias?: string[] };
export type Prospecto = LeadNovo & { endereco: string; link: string; categoria: string; falhas: string[]; gancho: string };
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
  if (a.fotos !== null && a.fotos < 5) p.push([a.fotos ? 1 : 3, a.fotos ? `Só ${a.fotos} ${a.fotos === 1 ? "foto" : "fotos"}` : "Nenhuma foto", "há poucas fotos"]);
  return p;
}
const ramoDe = (a: Achado) => ({ nome: a.nome, categorias: a.categorias ?? (a.categoria ? [a.categoria] : []) });
const soma = (p: Ponto[]) => p.reduce((s, x) => s + x[0], 0);
/** Pontos que já contam como perfil fraco. */
const FRACO = 2;
export const perfilFraco = (p: Ponto[]) => soma(p) >= FRACO;
/** Escolhe os melhores para a busca pedida, sem repetir quem já está no funil. */
export function escolher(todos: Achado[], modo: Modo, cidade: string, jaTem: Set<string>, nicho = ""): { vistos: number; mediana: number; lista: Prospecto[] } {
  const unicos = [...new Map(todos.map((a) => [a.id, a])).values()], base = doRamo(daCidade(unicos, cidade), nicho, ramoDe, unicos.slice(0, 20)), med = mediana(base.map((a) => a.avaliacoes)) ?? 0;
  const l = base.filter((a) => !jaTem.has(a.id)).map((a) => ({ a, p: modo === "site" ? faltaSite(a) : fraquezas(a, med) })).filter((x) => (modo === "site" ? x.p.length > 0 : perfilFraco(x.p)));
  // Quem tem telefone vem antes, porque dá para abordar. Sem site: mais avaliações primeiro, sinal de empresa com movimento. Perfil fraco: o mais fraco primeiro.
  l.sort((x, y) => Number(Boolean(y.a.tel)) - Number(Boolean(x.a.tel)) || (modo === "gmn" ? soma(y.p) - soma(x.p) : 0) || y.a.avaliacoes - x.a.avaliacoes);
  return { vistos: base.length, mediana: med, lista: l.slice(0, QUANTOS).map(({ a, p }) => {
    const o = [...p].sort((x, y) => y[0] - x[0]);
    return { id: a.id, nome: a.nome.slice(0, 200), nicho: "", url: a.url, tel: a.tel, nota: a.nota, avaliacoes: a.avaliacoes, site: faltaSite(a).length === 0, endereco: a.endereco, link: a.link, categoria: a.categoria ?? "", falhas: o.map((x) => x[1]), gancho: o.slice(0, 2).map((x) => x[2]).join(" e ") };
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

/** Empresa lida pela extensão na lista do Google Maps, no mesmo formato da API. */
export const daExtensao = (e: Lida): Achado => ({ id: e.id, nome: e.nome, endereco: e.endereco, cidade: lerEndereco(e.endereco).cidade, url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.nome)}&query_place_id=${e.id}`, tel: e.telefone, link: e.site, nota: e.nota, avaliacoes: e.avaliacoes, fotos: e.fotos, horario: e.horario, lat: e.lat, lng: e.lng, categoria: e.categorias[0] ?? "", categorias: e.categorias });
/** Bairros que mais aparecem nos endereços, para continuar a busca além dos 20 resultados de cada lista. */
export function bairros(l: Achado[], cidade: string): string[] {
  const m = new Map<string, number>();
  for (const a of daCidade(l, cidade)) { const b = / - ([^,]+?), [^,]+ - [A-Z]{2}(?:,|$)/.exec(a.endereco)?.[1]?.split(" - ").at(-1)?.trim(); if (b && !/\d/.test(b)) m.set(b, (m.get(b) ?? 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
/** A cidade que mais aparece na lista. */
export function cidadePrincipal(l: Achado[]): string {
  const m = new Map<string, number>(); for (const a of l) if (a.cidade) m.set(a.cidade, (m.get(a.cidade) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
/** Junta o que foi digitado com a cidade, sem repetir se a pessoa já escreveu "em Barra Velha". */
export function montarBusca(oque: string, cidade: string): string {
  const o = oque.trim().normalize("NFC"), c = cidade.trim(); if (!c) return o;
  const fim = ` em ${soCidade(c)}`, i = simples(o).lastIndexOf(fim);
  return `${i > 0 && /^[\s,/-]*([a-z]{2})?$/.test(simples(o).slice(i + fim.length)) ? o.slice(0, i) : o} em ${c}`;
}
const comecaCom = (c: Candidato, oque: string) => { const o = limpo(oque); return o.length > 2 && limpo(c.nome).startsWith(o); };
/** Só as empresas da cidade. A vizinha fica quando o nome é o que a pessoa digitou. */
export function daBusca(l: Candidato[], cidade: string, oque: string): Candidato[] {
  const certas = new Set(daCidade(l.flatMap((c) => c.achado ?? []), cidade).map((a) => a.id)), da = (c: Candidato) => !c.achado || certas.has(c.id);
  return [...l.filter(da), ...l.filter((c) => !da(c) && comecaCom(c, oque))];
}
/** Candidatos do ramo digitado. Sem os dados da lista não dá para saber, então ficam. */
export function candidatosDoRamo(l: Candidato[], oque: string, primeira = l): Candidato[] {
  return doRamo(l, oque, (c) => (c.achado ? ramoDe(c.achado) : { nome: c.nome, categorias: [c.categoria] }), primeira.slice(0, 20));
}
/** Veio um ramo, e não o nome de uma empresa? Só o ramo serve de termo para o mapa de posições. */
export const ehNicho = (oque: string, l: Candidato[]) => l.length >= 5 && (!l.some((c) => comecaCom(c, oque)) || soRamo(oque, l.map((c) => c.categoria)));
/** "corretor em Barra Velha" vira "corretor em Centro, Barra Velha", para a lista passar das 20 empresas que o Google mostra. */
export function buscaNoBairro(busca: string, bairro: string, cidade: string): string {
  const i = cidade ? simples(busca.normalize("NFC")).lastIndexOf(simples(cidade)) : -1, b = busca.normalize("NFC");
  return i < 0 ? `${b.trim()} ${bairro}${cidade ? `, ${cidade}` : ""}` : `${b.slice(0, i)}${bairro}, ${b.slice(i)}`;
}
/** Busca o nicho na cidade e depois bairro por bairro, até juntar 20 que se encaixam. No máximo 6 listas, para não cansar o Google. */
export async function varrerExtensao(nicho: string, cidade: string, modo: Modo, jaTem: Set<string>, buscar: (termo: string) => Promise<Lida[]>, aoAndar: (vistos: number) => void): Promise<Prospeccao> {
  const todos = new Map<string, Achado>(), feitos = new Set<string>(); let r = escolher([], modo, cidade, jaTem, nicho);
  for (let i = 0; i < 6 && r.lista.length < QUANTOS; i++) {
    const b = i ? bairros([...todos.values()], cidade).find((x) => !feitos.has(x)) : ""; if (b === undefined) break; feitos.add(b);
    let l: Lida[]; try { l = await buscar(b ? `${nicho} em ${b}, ${cidade}` : `${nicho} em ${cidade}`); } catch (e) { if (!i) throw e; break; } // o que já foi achado continua valendo
    for (const e of l) if (!e.fechado) todos.set(e.id, daExtensao(e));
    r = escolher([...todos.values()], modo, cidade, jaTem, nicho); aoAndar(r.vistos); if (!i && l.length < 15) break; // cidade pequena: a primeira lista já mostrou todas
  }
  return { demo: false, modo, ...r };
}
