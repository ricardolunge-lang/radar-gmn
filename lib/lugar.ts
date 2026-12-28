import type { Candidato, Concorrente, Perfil } from "./analise";
import { daCidade, quadrantes, type Achado } from "./prospectar";
const API = "https://places.googleapis.com/v1/";
/* eslint-disable @typescript-eslint/no-explicit-any */
async function google(caminho: string, chave: string, campos: string, corpo?: unknown): Promise<any> {
  const r = await fetch(API + caminho, { method: corpo ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(12000), headers: { "Content-Type": "application/json", "X-Goog-Api-Key": chave, "X-Goog-FieldMask": campos }, body: corpo ? JSON.stringify(corpo) : undefined });
  if (!r.ok) { console.error("Places", r.status, (await r.text()).slice(0, 500)); throw new Error(r.status === 429 ? "O limite de buscas do Google foi atingido. Tente mais tarde." : r.status === 403 ? "O Google recusou a chave. Confira se a conta de faturamento está ativa no Google Cloud." : `O Google recusou a busca (código ${r.status}).`); }
  return r.json();
}
const HOST_GOOGLE = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|share\.google|g\.page|(www\.|maps\.)?google\.com(\.br)?)$/;
export type Busca = { texto: string; lat?: number; lng?: number };
export function lerLinkMaps(url: string): Busca | null {
  const u = new URL(url), lugar = /\/maps\/place\/([^/@]+)/.exec(u.pathname)?.[1];
  const nome = lugar ? decodeURIComponent(lugar.replace(/\+/g, " ")) : u.searchParams.get("q") ?? u.searchParams.get("query");
  if (!nome) return null;
  const c = /!3d(-?[\d.]+)!4d(-?[\d.]+)/.exec(url) ?? /@(-?[\d.]+),(-?[\d.]+)/.exec(url);
  return { texto: nome, ...(c ? { lat: Number(c[1]), lng: Number(c[2]) } : {}) };
}
/** Aceita nome da empresa ou link do Google (inclusive o link curto de compartilhar). */
export async function entender(entrada: string): Promise<Busca> {
  const s = entrada.trim();
  if (!/^https?:\/\//i.test(s)) return { texto: s };
  let u = new URL(s);
  for (let i = 0; i < 6; i++) {
    if (u.hostname === "consent.google.com" && u.searchParams.get("continue")) u = new URL(u.searchParams.get("continue")!);
    if (u.protocol !== "https:" || !HOST_GOOGLE.test(u.hostname)) break;
    const lido = lerLinkMaps(u.href);
    if (lido) return lido;
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(8000), cache: "no-store" });
    r.body?.cancel().catch(() => {});
    const loc = r.headers.get("location");
    if (!loc) break;
    u = new URL(loc, u);
  }
  throw new Error("Não consegui ler esse link. Digite o nome da empresa e a cidade.");
}
export async function procurar(b: Busca, chave: string): Promise<Candidato[]> {
  const d = await google("places:searchText", chave, "places.id,places.displayName,places.formattedAddress,places.primaryTypeDisplayName", {
    textQuery: b.texto, languageCode: "pt-BR", regionCode: "BR", pageSize: 6,
    ...(b.lat !== undefined ? { locationBias: { circle: { center: { latitude: b.lat, longitude: b.lng }, radius: 500 } } } : {}),
  });
  return (d.places ?? []).map((p: any) => ({ id: p.id, nome: p.displayName?.text ?? "Sem nome", endereco: p.formattedAddress ?? "", categoria: p.primaryTypeDisplayName?.text ?? "" }));
}
export function converterPerfil(p: any): Perfil {
  const comp = (t: string) => p.addressComponents?.find((c: any) => c.types?.includes(t))?.longText ?? "";
  const datas = (p.reviews ?? []).map((r: any) => r.publishTime).filter(Boolean).sort();
  return {
    id: p.id, nome: p.displayName?.text ?? "Sem nome", categoria: p.primaryTypeDisplayName?.text ?? "", tipo: p.primaryType ?? "", endereco: p.formattedAddress ?? "",
    rua: comp("route"), numero: comp("street_number"), cep: comp("postal_code"), cidade: comp("administrative_area_level_2") || comp("locality"),
    telefone: p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? null, site: p.websiteUri ?? null, nota: p.rating ?? null, avaliacoes: p.userRatingCount ?? 0,
    fotos: p.photos?.length ?? 0, temHorario: Boolean(p.regularOpeningHours), aberto: !p.businessStatus || p.businessStatus === "OPERATIONAL", ultimaAvaliacao: datas.at(-1) ?? null, mapsUrl: p.googleMapsUri ?? null, lat: p.location?.latitude ?? null, lng: p.location?.longitude ?? null,
  };
}
export async function detalhes(id: string, chave: string): Promise<Perfil> {
  const campos = "id,displayName,formattedAddress,addressComponents,location,nationalPhoneNumber,internationalPhoneNumber,websiteUri,rating,userRatingCount,photos,regularOpeningHours,businessStatus,primaryType,primaryTypeDisplayName,googleMapsUri,reviews";
  return converterPerfil(await google(`places/${encodeURIComponent(id)}?languageCode=pt-BR&regionCode=BR`, chave, campos));
}
export async function concorrentes(p: Perfil, chave: string): Promise<{ consulta: string | null; lista: Concorrente[] }> {
  if (!p.categoria || !p.cidade) return { consulta: null, lista: [] };
  const consulta = `${p.categoria} em ${p.cidade}`;
  const d = await google("places:searchText", chave, "places.id,places.displayName,places.rating,places.userRatingCount,places.businessStatus", { textQuery: consulta, languageCode: "pt-BR", regionCode: "BR", pageSize: 10 });
  const l: Concorrente[] = (d.places ?? []).filter((x: any) => !x.businessStatus || x.businessStatus === "OPERATIONAL").map((x: any) => ({ id: x.id, nome: x.displayName?.text ?? "", nota: x.rating ?? null, avaliacoes: x.userRatingCount ?? 0, proprio: x.id === p.id }));
  return { consulta, lista: l };
}
export const PERFIL_DEMO: Perfil = { id: "demo", nome: "Clínica Exemplo (demonstração)", categoria: "Clínica de estética", tipo: "beauty_salon", endereco: "Rua Exemplo, 100, Barra Velha, SC", rua: "Rua Exemplo", numero: "100", cep: "88390-000", cidade: "Barra Velha", telefone: "(47) 90000-0000", site: null, nota: 4.3, avaliacoes: 18, fotos: 6, temHorario: true, aberto: true, ultimaAvaliacao: null, mapsUrl: null, lat: -26.637, lng: -48.684 };
export const CONCORRENTES_DEMO: Concorrente[] = [["Exemplo A", 4.9, 142], ["Exemplo B", 4.8, 87], ["Exemplo C", 4.7, 61], ["Exemplo D", 5, 33]].map(([n, r, a], i) => ({ id: `d${i}`, nome: `${n} (demonstração)`, nota: r as number, avaliacoes: a as number, proprio: false }));

/** Colocação da empresa para quem pesquisa perto de um ponto. Pede só o id, que não tem custo na Places API. 0 = fora dos 20 primeiros. */
export async function posicaoEm(id: string, termo: string, p: { lat: number; lng: number }, km: number, chave: string): Promise<number> {
  const d = await google("places:searchText", chave, "places.id", { textQuery: termo, languageCode: "pt-BR", regionCode: "BR", pageSize: 20, locationBias: { circle: { center: { latitude: p.lat, longitude: p.lng }, radius: km * 500 } } });
  return (d.places ?? []).findIndex((x: any) => x.id === id) + 1;
}
export const posicaoDemo = (i: number) => [0, 18, 14, 16, 0, 15, 8, 5, 9, 17, 11, 4, 2, 6, 13, 14, 7, 3, 8, 19, 0, 16, 12, 15, 0][i];

export function converterAchado(p: any): Achado {
  const comp = (t: string) => p.addressComponents?.find((c: any) => c.types?.includes(t))?.longText ?? "";
  return { id: p.id, nome: p.displayName?.text ?? "Sem nome", endereco: p.formattedAddress ?? "", cidade: comp("administrative_area_level_2") || comp("locality"), url: p.googleMapsUri ?? "", tel: p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? "", link: p.websiteUri ?? "", nota: p.rating ?? null, avaliacoes: p.userRatingCount ?? 0, fotos: p.photos?.length ?? 0, horario: Boolean(p.regularOpeningHours), lat: p.location?.latitude ?? null, lng: p.location?.longitude ?? null, categoria: p.primaryTypeDisplayName?.text ?? "" };
}
/** Uma busca do Google: até 3 páginas de 20. Cada página é uma chamada cobrada (Text Search Enterprise, 1.000 grátis por mês). */
async function paginas(consulta: string, chave: string, max: number, area?: unknown): Promise<Achado[]> {
  const campos = "nextPageToken,places.id,places.displayName,places.formattedAddress,places.addressComponents,places.location,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.photos,places.regularOpeningHours,places.businessStatus,places.googleMapsUri,places.primaryTypeDisplayName";
  const lista: Achado[] = []; let token = "";
  for (let i = 0; i < max; i++) {
    const d = await google("places:searchText", chave, campos, { textQuery: consulta, languageCode: "pt-BR", regionCode: "BR", pageSize: 20, includePureServiceAreaBusinesses: true, ...(area ? { locationRestriction: { rectangle: area } } : {}), ...(token ? { pageToken: token } : {}) });
    lista.push(...(d.places ?? []).filter((p: any) => !p.businessStatus || p.businessStatus === "OPERATIONAL").map(converterAchado));
    token = d.nextPageToken ?? ""; if (!token) break;
  }
  return lista;
}
/** Lista com site, nota e telefone de cada empresa. É uma chamada da cota cobrada, por isso só para o dono. */
export const procurarVarias = async (texto: string, chave: string): Promise<Candidato[]> => (await paginas(texto, chave, 1)).map((a) => ({ id: a.id, nome: a.nome, endereco: a.endereco, categoria: a.categoria ?? "", achado: a }));
/** Até 3 chamadas; se a cidade tiver mais empresas do que o Google mostra e faltar gente na lista, mais 4, uma por região. */
export async function varrer(nicho: string, cidade: string, chave: string, faltam: (l: Achado[]) => boolean): Promise<Achado[]> {
  const consulta = `${nicho} em ${cidade}`, r = await paginas(consulta, chave, 3);
  if (r.length < 50 || !faltam(r)) return r;
  const mais = await Promise.all(quadrantes(daCidade(r, cidade)).map((q) => paginas(consulta, chave, 1, q).catch((): Achado[] => [])));
  return [...r, ...mais.flat()];
}
export const ACHADOS_DEMO: Achado[] = Array.from({ length: 30 }, (_, i) => ({ id: `demo-${i}`, nome: `Empresa ${i + 1} (demonstração)`, endereco: `Rua Exemplo, ${i + 1}, Barra Velha, SC`, cidade: "", url: "https://www.google.com/maps", tel: i % 7 ? `(47) 90000-00${String(i).padStart(2, "0")}` : "", link: ["", "https://instagram.com/exemplo", "https://exemplo.com.br"][i % 3], nota: i % 9 ? 3.6 + (i % 5) * 0.35 : null, avaliacoes: i % 9 ? i * 7 : 0, fotos: i % 11, horario: i % 4 > 0, lat: null, lng: null }));
