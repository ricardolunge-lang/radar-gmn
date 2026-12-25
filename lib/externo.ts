import { mediana, simples, type Concorrente, type Item, type Perfil, type Status } from "./analise";
import { EXTRA } from "./textos";
/** Dados lidos pela extensão. Chegam pelo navegador, então são conferidos campo a campo. */
export type Aval = { dias: number; estrelas: number; respondida: boolean; texto?: string };
export type Leitura = {
  parcial?: true; // lida sem a extensão: só perfil básico, avaliações e concorrentes
  categorias: string[]; descricao: string; servicos: [string, string][]; posts: { dias: number; texto: string }[]; fotos: number; logo: boolean; feriado: boolean | null; hist: number[];
  destaque: Aval[]; recentes: Aval[] | null; temas: [string, number][]; atributos: number; redes: string[] | null; conc: { nome: string; fotos: number; categorias: string[]; avaliacoes: number }[];
};
type O = Record<string, unknown>;
const txt = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max).trim() : ""), arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const n = (x: unknown, min: number, max: number) => (typeof x === "number" && Number.isFinite(x) && x >= min && x <= max ? x : null);
const cats = (x: unknown) => arr(x).map((c) => txt(c, 100)).filter(Boolean).slice(0, 12);
export const idValido = (x: unknown): x is string => typeof x === "string" && /^[\w-]{3,300}$/.test(x);

/** "R. Tal, 417 - Bairro, Cidade - UF, 88390-000" */
export function lerEndereco(e: string) {
  const cep = /\d{5}-?\d{3}/.exec(e)?.[0] ?? "", cidade = /(?:^|, | - )([^,]+?) - [A-Z]{2}(?:,|$)/.exec(e)?.[1]?.split(" - ").at(-1)?.trim() ?? "";
  const m = /^((?:R\.|Rua|Av\.|Avenida|Rod\.|Rodovia|Estr\.|Estrada|Tv\.|Travessa|Al\.|Alameda|Praça|Pç\.|BR|SC)[^,]*)(?:,[^\d]*(\d+))?/i.exec(e);
  return { cep, cidade, rua: m?.[1]?.trim() ?? "", numero: m?.[2] ?? "" };
}
export function lerExterno(x: unknown, agora = Date.now()): { perfil: Perfil; leitura: Leitura; concorrentes: Concorrente[]; consulta: string | null } | null {
  const o = x as O | null, p = o?.empresa as O | undefined;
  if (o?.v !== 2 || !p || !idValido(p.id) || !txt(p.nome, 200)) return null;
  const endereco = txt(p.endereco, 300), categorias = cats(p.categorias), dias = (s: unknown) => Math.max(0, Math.round((agora / 1000 - (n(s, 1e8, 1e11) ?? 0)) / 86400));
  let site: string | null = null; try { const u = new URL(txt(p.site, 1000)); if (/^https?:$/.test(u.protocol)) site = u.href; } catch { /* sem site */ }
  const fotos = n(p.fotos, 0, 1e7) ?? 0;
  const perfil: Perfil = {
    id: p.id, nome: txt(p.nome, 200), categoria: categorias[0] ?? "", tipo: "x", endereco, ...lerEndereco(endereco), telefone: txt(p.telefone, 40) || null, site, nota: n(p.nota, 1, 5), avaliacoes: n(p.avaliacoes, 0, 1e7) ?? 0, fotos,
    temHorario: p.horario === true, aberto: p.fechado !== true, ultimaAvaliacao: null, mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(txt(p.nome, 200))}&query_place_id=${p.id}`, lat: n(p.lat, -85, 85), lng: n(p.lng, -180, 180), semDono: p.dono !== true,
  };
  const conc = arr(o.concorrentes).slice(0, 20).map((c) => c as O).filter((c) => c && txt(c.nome, 200));
  const leitura: Leitura = {
    categorias, descricao: txt(p.descricao, 1600).normalize("NFKC").slice(0, 800), // letras enfeitadas viram letras comuns
    fotos, logo: p.logo === true, feriado: typeof p.feriado === "boolean" ? p.feriado : null, atributos: n(p.atributos, 0, 500) ?? 0, hist: arr(p.hist).slice(0, 5).map((v) => n(v, 0, 1e7) ?? 0),
    servicos: arr(p.servicos).slice(0, 80).map((s) => [txt(arr(s)[0], 120), txt(arr(s)[1], 300)] as [string, string]).filter((s) => s[0]),
    posts: arr(p.posts).slice(0, 10).map((s) => ({ dias: dias(arr(s)[0]), texto: txt(arr(s)[1], 160) })).sort((a, b) => a.dias - b.dias),
    destaque: arr(p.reviews).slice(0, 20).map((r) => r as O).filter((r) => r && n(r.estrelas, 1, 5)).map((r) => ({ dias: dias(r.em), estrelas: r.estrelas as number, respondida: r.respondida === true, texto: txt(r.texto, 220) })),
    recentes: Array.isArray(o.recentes) ? o.recentes.slice(0, 30).map((r) => r as O).filter((r) => r && n(r.dias, 0, 20000) !== null).map((r) => ({ dias: r.dias as number, estrelas: n(r.estrelas, 0, 5) ?? 0, respondida: r.respondida === true })) : null,
    temas: arr(p.temas).slice(0, 10).map((t) => [txt(arr(t)[0], 40), n(arr(t)[1], 0, 1e6) ?? 0] as [string, number]).filter((t) => t[0]), redes: Array.isArray(o.redes) ? o.redes.map((r) => txt(r, 100)).filter(Boolean).slice(0, 8) : null,
    conc: conc.filter((c) => c.id !== p.id).map((c) => ({ nome: txt(c.nome, 200), fotos: n(c.fotos, 0, 1e7) ?? 0, categorias: cats(c.categorias), avaliacoes: n(c.avaliacoes, 0, 1e7) ?? 0 })),
  };
  return { perfil, leitura, consulta: txt(o.consulta, 150) || null, concorrentes: conc.map((c) => ({ id: txt(c.id, 300), nome: txt(c.nome, 200), nota: n(c.nota, 1, 5), avaliacoes: n(c.avaliacoes, 0, 1e7) ?? 0, proprio: c.id === p.id })) };
}
const s = (q: number, um: string, mais: string) => `${q} ${q === 1 ? um : mais}`;
/** Avaliações que valem para medir resposta: as mais recentes; sem elas, as que o Google põe em destaque. */
const base = (l: Leitura) => (l.recentes?.length ? l.recentes : l.destaque);
export const novas90 = (l: Leitura) => (l.recentes ? l.recentes.filter((r) => r.dias <= 90).length : null);
const criticas = (l: Leitura) => l.destaque.filter((r) => r.estrelas <= 3);
/** Categorias que pelo menos 2 dos 10 primeiros usam e esta empresa não. */
export function categoriasQueFaltam(l: Leitura): string[] {
  const m = new Map<string, number>(), tem = new Set(l.categorias.map(simples)); for (const c of l.conc.slice(0, 10)) for (const k of new Set(c.categorias)) if (!tem.has(simples(k))) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m].filter((x) => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
}
/** Troca os itens que antes eram conferidos à mão pelo que foi lido e acrescenta os novos. */
export function completar(itens: Item[], l: Leitura, p: Perfil): Item[] {
  const m = new Map<string, [Status, string, string?]>(), t = (v: number, ok: number, meio: number): Status => (v >= ok ? "ok" : v >= meio ? "parcial" : "ruim");
  const cidade = simples(p.cidade), d = simples(l.descricao);
  m.set("descricao", l.descricao ? [l.descricao.length >= 250 && (!cidade || d.includes(cidade)) ? "ok" : "parcial", `Descrição com ${l.descricao.length} letras.${cidade && !d.includes(cidade) ? " Não cita a cidade." : ""}`] : ["ruim", "O perfil não tem descrição."]);
  m.set("servicos", [t(l.servicos.length, 5, 1), l.servicos.length ? `${s(l.servicos.length, "serviço cadastrado", "serviços cadastrados")}: ${l.servicos.slice(0, 6).map((x) => x[0]).join(", ")}${l.servicos.length > 6 ? "…" : ""}` : "Nenhum serviço cadastrado aparece no perfil."]);
  if (l.servicos.length) { const c = l.servicos.filter((x) => x[1].length >= 40).length; m.set("servicos-texto", [t(c / l.servicos.length, 0.8, 0.3), `${c} de ${l.servicos.length} serviços têm explicação.`]); }
  m.set("postagens", l.posts.length ? [l.posts[0].dias <= 30 ? "ok" : l.posts[0].dias <= 90 ? "parcial" : "ruim", `Última postagem há ${s(l.posts[0].dias, "dia", "dias")}: "${l.posts[0].texto.slice(0, 80)}${l.posts[0].texto.length > 80 ? "…" : ""}"`] : ["ruim", "Nenhuma postagem aparece no perfil."]);
  m.set("secundarias", l.categorias.length > 1 ? ["ok", `Categorias: ${l.categorias.join(", ")}.`] : ["ruim", `Só a categoria principal: ${l.categorias[0] ?? "nenhuma"}.`]);
  const falta = categoriasQueFaltam(l); if (l.conc.length >= 5) m.set("categorias-conc", falta.length ? ["parcial", `Concorrentes da mesma busca usam: ${falta.join(", ")}.`, `Avaliar se a empresa faz esses serviços e, se fizer, adicionar: ${falta.join(", ")}.`] : ["ok", "Usa as categorias mais comuns entre os concorrentes."]);
  const b = base(l); if (b.length) { const r = b.filter((x) => x.respondida).length; m.set("respostas", [t(r / b.length, 0.9, 0.5), `${r} de ${b.length} avaliações ${l.recentes?.length ? "mais recentes" : "em destaque"} têm resposta.`]); }
  const c = criticas(l), sem = c.filter((x) => !x.respondida); if (c.length) m.set("negativas", sem.length ? ["ruim", `${s(sem.length, "crítica sem resposta", "críticas sem resposta")} entre as avaliações ${l.parcial ? "mais recentes" : "em destaque"}: "${(sem[0].texto ?? "").slice(0, 120)}${(sem[0].texto ?? "").length > 120 ? "…" : ""}"`] : ["ok", `As críticas ${l.parcial ? "mais recentes" : "em destaque"} foram respondidas.`]);
  const ult = Math.min(...[...(l.recentes ?? []), ...l.destaque].map((x) => x.dias)), n90 = novas90(l);
  if (Number.isFinite(ult)) m.set("avaliacao-recente", [ult <= 30 ? "ok" : ult <= 90 ? "parcial" : "ruim", `Última avaliação lida há ${s(ult, "dia", "dias")}.`]);
  if (n90 !== null) m.set("ritmo", [t(n90, 9, 3), `${n90 === l.recentes!.length && n90 < p.avaliacoes ? `Pelo menos ${n90}` : n90} avaliações novas nos últimos 3 meses.`]);
  const med = l.conc.length >= 5 ? mediana(l.conc.map((x) => x.fotos)) : null; if (med !== null) m.set("fotos-conc", [l.fotos >= med ? "ok" : l.fotos >= med / 2 ? "parcial" : "ruim", `${s(l.fotos, "foto", "fotos")}; o concorrente do meio da lista tem ${med}.`]);
  if (!l.logo) m.set("capa", ["ruim", "O perfil não mostra logo."]);
  if (l.redes) m.set("redes-perfil", l.redes.length ? ["ok", `Ligadas: ${l.redes.join(", ")}.`] : ["ruim", "Nenhuma rede social aparece ligada ao perfil na Busca."]);
  if (l.feriado !== null) m.set("feriados", [l.feriado ? "ok" : "ruim", l.feriado ? "O próximo feriado tem horário informado." : "O Google avisa que o feriado pode mudar o horário, porque ninguém confirmou."]);
  m.set("atributos", [t(l.atributos, 6, 1), l.atributos ? `${s(l.atributos, "informação extra marcada", "informações extras marcadas")}, como pagamento e acesso.` : "Nenhuma informação extra, como formas de pagamento e acesso."]);
  if (l.parcial) { for (const k of ["descricao", "servicos", "servicos-texto", "postagens", "fotos-conc", "capa", "redes-perfil", "feriados", "atributos"]) m.delete(k); if (l.categorias.length < 2) { m.delete("secundarias"); m.delete("categorias-conc"); } }
  const feitos = itens.map((i) => { const x = m.get(i.id); return x ? { ...i, status: x[0], achado: x[1], acao: x[2] ?? i.acao, manual: false } : i; }), ja = new Set(itens.map((i) => i.id));
  for (const [id, x] of m) if (!ja.has(id) && EXTRA[id]) { const { fazer, ...e } = EXTRA[id]; feitos.push({ id, ...e, status: x[0], achado: x[1], acao: x[2] ?? fazer }); }
  return feitos;
}
/** Fatos fortes e medidos, para o cliente ver. */
export function fatosDaLeitura(l: Leitura): [string, string][] {
  const f: [string, string][] = [], b = base(l), sem = b.filter((x) => !x.respondida).length, n90 = novas90(l), cr = criticas(l).filter((x) => !x.respondida).length;
  if (b.length >= 3 && sem) f.push([`${sem} de ${b.length}`, `avaliações ${l.recentes?.length ? "mais recentes" : "em destaque"} estão sem resposta`]);
  if (cr) f.push([String(cr), cr === 1 ? `crítica ${l.parcial ? "recente" : "em destaque"} sem resposta da empresa` : `críticas ${l.parcial ? "recentes" : "em destaque"} sem resposta da empresa`]);
  if (l.parcial) { if (n90 !== null && n90 < 9) f.push([String(n90), n90 === 1 ? "avaliação nova nos últimos 3 meses" : "avaliações novas nos últimos 3 meses"]); return f; }
  if (!l.posts.length) f.push(["Nenhuma", "postagem no perfil"]); else if (l.posts[0].dias > 30) f.push([`${l.posts[0].dias} dias`, "sem postagem nova no perfil"]);
  if (n90 !== null && n90 < 9) f.push([String(n90), n90 === 1 ? "avaliação nova nos últimos 3 meses" : "avaliações novas nos últimos 3 meses"]);
  const med = l.conc.length >= 5 ? mediana(l.conc.map((x) => x.fotos)) : null; if (med !== null && l.fotos < med) f.push([String(l.fotos), `${l.fotos === 1 ? "foto" : "fotos"} no perfil, enquanto o concorrente do meio da lista tem ${med}`]);
  return f;
}
