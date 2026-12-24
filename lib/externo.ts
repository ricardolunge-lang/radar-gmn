import type { Concorrente, Item, Perfil } from "./analise";
/** Dados lidos pela extensão na tela do Maps. Chegam pelo navegador, então são conferidos campo a campo. */
export type Lido = { reviews: number; respondidas: number; recente: boolean; feriado: boolean | null; servicos: boolean | null };
const txt = (x: unknown, max: number) => (typeof x === "string" ? x.slice(0, max).trim() : "");
const n = (x: unknown, min: number, max: number) => (typeof x === "number" && Number.isFinite(x) && x >= min && x <= max ? x : null);
export const idValido = (x: unknown): x is string => typeof x === "string" && /^[\w-]{3,300}$/.test(x);

export function lerExterno(x: unknown): { perfil: Perfil; lido: Lido; concorrentes: Concorrente[]; consulta: string | null } | null {
  const o = x as { perfil?: Record<string, unknown>; concorrentes?: unknown; consulta?: unknown }, p = o?.perfil;
  if (!p || !idValido(p.id) || !txt(p.nome, 200)) return null;
  const endereco = txt(p.endereco, 300);
  // "R. Tal, 417 - Bairro, Cidade - UF, 88390-000"
  const cep = /\d{5}-?\d{3}/.exec(endereco)?.[0] ?? "", cid = /(?:^|, | - )([^,]+?) - [A-Z]{2}(?:,|$)/.exec(endereco)?.[1]?.split(" - ").at(-1)?.trim() ?? "";
  const m = /^((?:R\.|Rua|Av\.|Avenida|Rod\.|Rodovia|Estr\.|Estrada|Tv\.|Travessa|Al\.|Alameda|Praça|Pç\.|BR|SC)[^,]*)(?:,[^\d]*(\d+))?/i.exec(endereco);
  let site: string | null = null; try { const u = new URL(txt(p.site, 1000)); if (/^https?:$/.test(u.protocol)) site = u.href; } catch { /* sem site */ }
  const perfil: Perfil = {
    id: p.id, nome: txt(p.nome, 200), categoria: txt(p.categoria, 100), tipo: "x", endereco, rua: m?.[1]?.trim() ?? "", numero: m?.[2] ?? "", cep, cidade: cid,
    telefone: txt(p.telefone, 40) || null, site, nota: n(p.nota, 1, 5), avaliacoes: n(p.avaliacoes, 0, 1e7) ?? 0, fotos: null, temHorario: p.temHorario === true, aberto: p.aberto !== false,
    ultimaAvaliacao: null, mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(txt(p.nome, 200))}&query_place_id=${p.id}`, lat: n(p.lat, -85, 85), lng: n(p.lng, -180, 180), semDono: p.reivindicar === true,
  };
  const conc = (Array.isArray(o.concorrentes) ? o.concorrentes.slice(0, 20) : []).flatMap((c: Record<string, unknown>) => (c && txt(c.nome, 200) ? [{ id: txt(c.id, 300), nome: txt(c.nome, 200), nota: n(c.nota, 1, 5), avaliacoes: n(c.avaliacoes, 0, 1e7) ?? 0, proprio: c.id === p.id }] : []));
  const b = (v: unknown) => (typeof v === "boolean" ? v : null);
  return { perfil, concorrentes: conc, consulta: txt(o.consulta, 150) || null, lido: { reviews: n(p.reviews, 0, 100) ?? 0, respondidas: n(p.respondidas, 0, 100) ?? 0, recente: p.recente === true, feriado: b(p.feriado), servicos: b(p.servicos) } };
}
/** Preenche com o que a extensão viu os itens que a API do Google não entrega. */
export function completar(itens: Item[], l: Lido): Item[] {
  const muda: Record<string, Partial<Item> | false> = {
    respostas: l.reviews > 0 && { status: l.respondidas === l.reviews ? "ok" : l.respondidas >= l.reviews / 2 ? "parcial" : "ruim", achado: `${l.respondidas} de ${l.reviews} avaliações visíveis têm resposta.` },
    "avaliacao-recente": l.recente && { status: "ok", achado: "Há avaliação dos últimos 3 meses." },
    feriados: l.feriado !== null && { status: l.feriado ? "ok" : "ruim", achado: l.feriado ? "O próximo feriado tem horário informado." : "O Google avisa que o horário do próximo feriado pode ser diferente." },
    servicos: l.servicos === true && { status: "ok", achado: "Há serviços, produtos ou cardápio no perfil." },
  };
  return itens.map((i) => { const m = muda[i.id]; return m ? { ...i, ...m, manual: false } : i; });
}
