// O relatório do cliente viaja dentro do próprio link (depois do #). Nada fica guardado em servidor.
import { itensPerfil, prioridades, type Concorrente, type Item, type Perfil, type Resultado, type Status } from "./analise";
import { SITE } from "./textos";

export type DadosCliente = {
  v: 1; data: string; nome: string; categoria: string; cidade: string; nota: number | null; avaliacoes: number; fotos: number; temSite: boolean;
  situacao: "lido" | "sem" | "erro"; consulta: string | null; conc: [string, number | null, number][]; st: Record<string, Status>; quem: string; contato: string;
};
export function montarDados(r: Resultado, itens: Item[], m: { nome: string; contato: string }): DadosCliente {
  const p = r.perfil, lido = itens.some((i) => i.area !== "perfil");
  return {
    v: 1, data: new Date().toISOString().slice(0, 10), nome: p.nome, categoria: p.categoria, cidade: p.cidade, nota: p.nota, avaliacoes: p.avaliacoes, fotos: p.fotos, temSite: Boolean(p.site),
    situacao: lido ? "lido" : r.siteAnalisado ? "erro" : "sem", consulta: r.consulta,
    conc: r.concorrentes.filter((c) => !c.proprio).map((c, i) => [i < 5 ? c.nome : "", c.nota, c.avaliacoes]),
    st: Object.fromEntries(itens.map((i) => [i.id, i.status])), quem: m.nome, contato: m.contato,
  };
}
/** Refaz os itens a partir dos dados do link, com os textos atuais. */
export function itensDoCliente(d: DadosCliente): Item[] {
  const p: Perfil = { id: "", nome: d.nome, categoria: d.categoria, tipo: "x", endereco: "", rua: "", numero: "", cep: "", cidade: d.cidade, telefone: null, site: d.temSite ? "https://x.invalid" : null, nota: d.nota, avaliacoes: d.avaliacoes, fotos: d.fotos, temHorario: true, aberto: d.st.aberto === undefined, ultimaAvaliacao: null, mapsUrl: null };
  const conc: Concorrente[] = d.conc.map(([nome, nota, avaliacoes], i) => ({ id: String(i), nome, nota, avaliacoes, proprio: false }));
  const perfil = itensPerfil(p, conc).filter((i) => d.st[i.id]).map((i) => ({ ...i, status: d.st[i.id] }));
  // "site no perfil" apontando para rede social tem texto próprio
  const site = Object.entries(SITE).filter(([id]) => d.st[id]).map(([id, t]) => ({ id, ...t, status: d.st[id], achado: "", acao: "" }));
  return [...perfil, ...site];
}
export { prioridades };

const paraTexto = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const paraBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function passar(b: Uint8Array, t: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
}
export async function codificar(d: DadosCliente): Promise<string> {
  return paraTexto(await passar(new TextEncoder().encode(JSON.stringify(d)), new CompressionStream("deflate-raw")));
}
export async function decodificar(s: string): Promise<DadosCliente> {
  if (s.length > 20000) throw new Error("link grande demais");
  const d = JSON.parse(new TextDecoder().decode(await passar(paraBytes(s), new DecompressionStream("deflate-raw")))) as DadosCliente;
  const txt = [d.nome, d.categoria, d.cidade, d.data, d.quem, d.contato].every((x) => typeof x === "string");
  if (d.v !== 1 || !txt || !Array.isArray(d.conc) || typeof d.avaliacoes !== "number" || !d.st || Object.values(d.st).some((x) => !["ok", "parcial", "ruim", "conferir"].includes(x))) throw new Error("link inválido");
  return d;
}
