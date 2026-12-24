import { prioridades, type Area, type Item, type Status } from "./analise";
import type { DadosCliente } from "./link";
import { leadValido, type Lead } from "./leads";
import { demandaValida, type Demanda } from "./demanda";
import { propostaValida, type Proposta } from "./proposta";
import { PASSOS } from "./passos";
export const COLUNAS = { fazer: "A fazer", fazendo: "Fazendo", cliente: "Esperando cliente", feito: "Feito" } as const;
export type Coluna = keyof typeof COLUNAS;
export type Cartao = { id: string; titulo: string; area: Area | "meu"; coluna: Coluna; passos: { t: string; ok: boolean }[]; nota: string };
export type Empresa = { id: string; nome: string; cidade: string; site: string | null; antes: DadosCliente; agora: DadosCliente; cartoes: Cartao[]; tel?: string; endereco?: string };
export type Quadro = { empresas: Empresa[]; leads?: Lead[]; demandas?: Demanda[]; propostas?: Record<string, Proposta> };

/** Guarda a análise no quadro. A primeira vira o "antes"; as seguintes atualizam o "agora" sem mexer no que já foi trabalhado. */
export function juntar(e: Empresa | undefined, id: string, site: string | null, foto: DadosCliente, itens: Item[], contato: { tel?: string; endereco?: string } = {}): Empresa {
  const { antes: _fora, ...f } = foto, agora = f as DadosCliente;
  if (e && !agora.grade && e.agora.grade) agora.grade = e.agora.grade;
  const cartoes = e ? e.cartoes.map((c) => ({ ...c })) : [];
  const st = new Map(itens.map((i) => [i.id, i.status]));
  for (const c of cartoes) if (st.get(c.id) === "ok") c.coluna = "feito";
  for (const i of prioridades(itens)) {
    const c = cartoes.find((x) => x.id === i.id);
    if (!c) cartoes.push({ id: i.id, titulo: i.titulo, area: i.area, coluna: "fazer", passos: (PASSOS[i.id] ?? [i.acao]).map((t) => ({ t, ok: false })), nota: "" });
  }
  // a primeira grade medida também vale como ponto de partida
  const antes = e ? (e.antes.grade || !agora.grade ? e.antes : { ...e.antes, grade: agora.grade }) : agora;
  return { id, nome: foto.nome, cidade: foto.cidade, site: site ?? e?.site ?? null, antes, agora, cartoes, tel: contato.tel || e?.tel, endereco: contato.endereco || e?.endereco };
}
/** Marcações à mão para começar uma nova análise: o que foi feito no quadro conta como certo. */
export function marcasSalvas(e: Empresa): Map<string, Status> {
  const m = new Map(Object.entries(e.agora.st));
  for (const c of e.cartoes) if (c.coluna === "feito" && m.has(c.id)) m.set(c.id, "ok");
  return m;
}
export function quadroValido(q: unknown): q is Quadro {
  const x = q as Quadro;
  const p = x?.propostas;
  return !!x && (x.demandas === undefined || (Array.isArray(x.demandas) && x.demandas.length <= 300 && x.demandas.every(demandaValida))) && (p === undefined || (typeof p === "object" && p !== null && Object.keys(p).length <= 1000 && Object.values(p).every(propostaValida))) && (x.leads === undefined || (Array.isArray(x.leads) && x.leads.length <= 3000 && x.leads.every(leadValido))) && Array.isArray(x.empresas) && x.empresas.length <= 300 && x.empresas.every((e) => typeof e?.id === "string" && typeof e.nome === "string" && !!e.antes?.st && !!e.agora?.st && Array.isArray(e.cartoes) && e.cartoes.every((c) => typeof c?.id === "string" && typeof c.titulo === "string" && c.coluna in COLUNAS && Array.isArray(c.passos)));
}
