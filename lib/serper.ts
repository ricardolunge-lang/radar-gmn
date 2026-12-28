import type { Candidato, Concorrente } from "./analise";
import { idValido, lerEndereco, type Aval, type Leitura } from "./externo";
import type { Perfil } from "./analise";
import { gravarArq, lerArq } from "./guarda";
import { daCidade, type Achado } from "./prospectar";
// Fonte de dados para quando não há extensão (celular). A chave é do dono, fica no Blob privado e nunca volta para a tela.
const ARQ = "conexao.json", API = process.env.VERCEL ? "https://google.serper.dev" : process.env.SERPER_TESTE || "https://google.serper.dev";
type Conexao = { chave: string };
let copia: { chave: string; em: number } | null = null;
export async function chaveSerper(): Promise<string> {
  if (!copia || Date.now() - copia.em > (copia.chave ? 10 : 1) * 60e3) copia = { chave: (await lerArq<Conexao>(ARQ, { chave: "" })).dado.chave, em: Date.now() };
  return copia.chave;
}
export async function guardarChave(chave: string) { const { versao } = await lerArq<Conexao>(ARQ, { chave: "" }); await gravarArq(ARQ, { chave }, versao); copia = { chave, em: Date.now() }; }

type O = Record<string, unknown>;
export class ErroSerper extends Error {}
async function pedir(caminho: string, chave: string, corpo: O): Promise<O> {
  const r = await fetch(`${API}/${caminho}`, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(20000), headers: { "Content-Type": "application/json", "X-API-KEY": chave }, body: JSON.stringify({ gl: "br", hl: "pt-br", ...corpo }) });
  if (!r.ok) {
    const t = (await r.text()).slice(0, 300); console.error("Serper", r.status, t);
    throw new ErroSerper(/credit/i.test(t) ? "As consultas do Serper acabaram. Coloque mais crédito em serper.dev ou use o computador com a extensão." : r.status === 401 || r.status === 403 ? "O Serper não aceitou a chave. Confira na página Usar no celular." : "O Serper não respondeu agora. Tente de novo em um minuto.");
  }
  return (await r.json()) as O;
}
/** Confere a chave com uma busca de verdade, que gasta 1 consulta. */
export const testar = (chave: string) => pedir("search", chave, { q: "padaria" });
/** Quantas consultas ainda restam. null se o Serper não informar. */
export async function saldo(chave: string): Promise<number | null> {
  try { const r = await fetch(`${API}/account`, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { "X-API-KEY": chave } }); const b = ((await r.json()) as O).balance; return r.ok && typeof b === "number" ? b : null; } catch { return null; }
}
const txt = (x: unknown, n = 300) => (typeof x === "string" ? x.trim().slice(0, n) : ""), nu = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
type Lugar = { id: string; nome: string; endereco: string; categorias: string[]; telefone: string; site: string; nota: number | null; avaliacoes: number; horario: boolean; lat: number | null; lng: number | null };
export function lerLugares(d: O): Lugar[] {
  return (Array.isArray(d.places) ? (d.places as O[]) : []).filter((p) => p && idValido(p.placeId) && txt(p.title)).map((p) => ({
    id: p.placeId as string, nome: txt(p.title, 200), endereco: txt(p.address), categorias: [...new Set([txt(p.type, 100), ...(Array.isArray(p.types) ? p.types.map((t) => txt(t, 100)) : [])])].filter(Boolean).slice(0, 12), telefone: txt(p.phoneNumber, 40), site: /^https?:\/\//i.test(txt(p.website, 1000)) ? txt(p.website, 1000) : "",
    nota: nu(p.rating), avaliacoes: nu(p.ratingCount) ?? 0, horario: Boolean(p.openingHours && Object.keys(p.openingHours as O).length), lat: nu(p.latitude), lng: nu(p.longitude),
  }));
}
const mapsDe = (l: Lugar) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.nome)}&query_place_id=${l.id}`;
export const lista = async (chave: string, q: string, ponto?: { lat: number; lng: number; zoom?: number }) => lerLugares(await pedir("maps", chave, { q, ...(ponto ? { ll: `@${ponto.lat.toFixed(6)},${ponto.lng.toFixed(6)},${ponto.zoom ?? 15}z` } : {}) }));
export const candidatos = (l: Lugar[]): Candidato[] => l.slice(0, 40).map((p) => ({ id: p.id, nome: p.nome, endereco: p.endereco, categoria: p.categorias[0] ?? "", achado: paraAchado(p) }));
export const paraAchado = (p: Lugar): Achado => ({ id: p.id, nome: p.nome, endereco: p.endereco, cidade: lerEndereco(p.endereco).cidade, url: mapsDe(p), tel: p.telefone, link: p.site, nota: p.nota, avaliacoes: p.avaliacoes, fotos: null, horario: p.horario, lat: p.lat, lng: p.lng, categoria: p.categorias[0] ?? "", categorias: p.categorias });
export function lerAvaliacoes(d: O, agora = Date.now()): Aval[] {
  return (Array.isArray(d.reviews) ? (d.reviews as O[]) : []).flatMap((r) => { const t = Date.parse(txt(r?.isoDate, 40)), e = nu(r?.rating); return Number.isFinite(t) && e ? [{ dias: Math.max(0, Math.floor((agora - t) / 864e5)), estrelas: e, respondida: Boolean(r.response), texto: txt(r.snippet, 220) }] : []; });
}
/** Perfil, até 20 avaliações mais recentes e concorrentes: cerca de 8 consultas. */
export async function analisar(id: string, chave: string): Promise<{ perfil: Perfil; leitura: Leitura; concorrentes: Concorrente[]; consulta: string | null }> {
  const p = lerLugares(await pedir("maps", chave, { placeId: id })).find((x) => x.id === id); if (!p) throw new ErroSerper("Não achei os dados dessa empresa. Tente pelo computador, com a extensão.");
  const e = lerEndereco(p.endereco), consulta = p.categorias[0] ? `${p.categorias[0]}${e.cidade ? ` em ${e.cidade}` : ""}` : null;
  const avals = async (): Promise<Aval[] | null> => {
    if (!p.avaliacoes) return [];
    try { const a = await pedir("reviews", chave, { placeId: id, sortBy: "newest" }), l = lerAvaliacoes(a); if (!txt(a.nextPageToken, 2000)) return l; return [...l, ...lerAvaliacoes(await pedir("reviews", chave, { placeId: id, sortBy: "newest", nextPageToken: a.nextPageToken }).catch(() => ({})))]; } catch { return null; }
  };
  const [rec, conc] = await Promise.all([avals(), consulta ? lista(chave, consulta).catch((): Lugar[] => []) : []]);
  return {
    consulta, perfil: { id, nome: p.nome, categoria: p.categorias[0] ?? "", tipo: "x", endereco: p.endereco, ...e, telefone: p.telefone || null, site: p.site || null, nota: p.nota, avaliacoes: p.avaliacoes, fotos: null, temHorario: p.horario, aberto: true, ultimaAvaliacao: null, mapsUrl: mapsDe(p), lat: p.lat, lng: p.lng },
    concorrentes: conc.map((c) => ({ id: c.id, nome: c.nome, nota: c.nota, avaliacoes: c.avaliacoes, proprio: c.id === id })),
    leitura: { parcial: true, categorias: p.categorias, descricao: "", servicos: [], posts: [], fotos: 0, logo: true, feriado: null, hist: [], destaque: rec ?? [], recentes: rec, temas: [], atributos: 0, redes: null, conc: conc.filter((c) => c.id !== id).map((c) => ({ nome: c.nome, fotos: 0, categorias: c.categorias, avaliacoes: c.avaliacoes })) },
  };
}
/** Busca o nicho e segue por outros termos até ter gente suficiente. Cada lista gasta 3 consultas; no máximo 5 listas. */
export async function varrer(nicho: string, cidade: string, chave: string, bairros: (l: Achado[]) => string[], faltam: (l: Achado[]) => boolean): Promise<Achado[]> {
  const todos = new Map<string, Achado>(), feitos = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const b = i ? bairros(daCidade([...todos.values()], cidade)).find((x) => !feitos.has(x)) : ""; if (b === undefined) break; feitos.add(b);
    let l: Lugar[]; try { l = await lista(chave, b ? `${nicho} em ${b}, ${cidade}` : `${nicho} em ${cidade}`); } catch (e) { if (!i) throw e; break; }
    for (const p of l) todos.set(p.id, paraAchado(p));
    if ((!i && l.length < 15) || !faltam([...todos.values()])) break;
  }
  return [...todos.values()];
}
