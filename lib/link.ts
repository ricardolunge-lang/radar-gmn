// O relatório do cliente viaja dentro do próprio link (depois do #). Nada fica guardado em servidor.
import { itensPerfil, prioridades, type Concorrente, type Item, type Perfil, type Resultado, type Status } from "./analise";
import { gradeValida, type Grade } from "./grade";
import { total, type Demanda } from "./demanda";
import { fatosDaLeitura } from "./externo";
import { EXTRA, SITE } from "./textos";

export type DadosCliente = {
  v: 1; data: string; nome: string; categoria: string; cidade: string; nota: number | null; avaliacoes: number; fotos: number | null; temSite: boolean;
  situacao: "lido" | "sem" | "erro"; consulta: string | null; conc: [string, number | null, number][]; st: Record<string, Status>; quem: string; contato: string;
  grade?: Grade; antes?: DadosCliente;
  pos?: [number, number]; // lugar na busca (0 = fora) e quantas foram vistas
  fatos?: [string, string][];
  demanda?: { cidade: string; data: string; total: number; top: [string, number][] };
};
export function montarDados(r: Resultado, itens: Item[], m: { nome: string; contato: string }, grade?: Grade | null, antes?: DadosCliente | null, dem?: Demanda | null): DadosCliente {
  const p = r.perfil, lido = itens.some((i) => i.area !== "perfil");
  return {
    v: 1, data: new Date().toISOString().slice(0, 10), nome: p.nome, categoria: p.categoria, cidade: p.cidade, nota: p.nota, avaliacoes: p.avaliacoes, fotos: p.fotos, temSite: Boolean(p.site),
    situacao: lido ? "lido" : r.siteAnalisado ? "erro" : "sem", consulta: r.consulta,
    conc: r.concorrentes.filter((c) => !c.proprio).map((c, i) => [i < 5 ? c.nome : "", c.nota, c.avaliacoes]),
    st: Object.fromEntries(itens.map((i) => [i.id, i.status])), quem: m.nome, contato: m.contato,
    ...(r.consulta && r.concorrentes.length > 2 ? { pos: [r.concorrentes.findIndex((c) => c.proprio) + 1, r.concorrentes.length] as [number, number] } : {}),
    ...(r.leitura ? { fatos: fatosDaLeitura(r.leitura) } : {}),
    ...(dem ? { demanda: { cidade: dem.cidade, data: dem.data, total: total(dem), top: dem.termos.slice(0, 6) } } : {}),
    ...(grade ? { grade } : {}),
    // no "antes" só vai o que a comparação usa; os nomes dos concorrentes ficam de fora
    ...(antes ? { antes: { ...antes, antes: undefined, fatos: undefined, demanda: undefined, quem: "", contato: "", consulta: null, conc: antes.conc.map((c) => ["", c[1], c[2]] as [string, number | null, number]) } } : {}),
  };
}
/** Refaz os itens a partir dos dados do link, com os textos atuais. */
export function itensDoCliente(d: DadosCliente): Item[] {
  const p: Perfil = { id: "", nome: d.nome, categoria: d.categoria, tipo: "x", endereco: "", rua: "", numero: "", cep: "", cidade: d.cidade, telefone: null, site: d.temSite ? "https://x.invalid" : null, nota: d.nota, avaliacoes: d.avaliacoes, fotos: d.fotos, temHorario: true, aberto: d.st.aberto === undefined, ultimaAvaliacao: null, mapsUrl: null, lat: null, lng: null, semDono: d.st.dono === undefined ? undefined : d.st.dono === "ruim" };
  const conc: Concorrente[] = d.conc.map(([nome, nota, avaliacoes], i) => ({ id: String(i), nome, nota, avaliacoes, proprio: false }));
  const perfil = itensPerfil(p, conc).filter((i) => d.st[i.id]).map((i) => ({ ...i, status: d.st[i.id] }));
  // "site no perfil" apontando para rede social tem texto próprio
  const site = Object.entries({ ...EXTRA, ...SITE }).filter(([id]) => d.st[id]).map(([id, t]) => ({ id, area: t.area, titulo: t.titulo, peso: t.peso, cliente: t.cliente, bom: t.bom, status: d.st[id], achado: "", acao: "" }));
  return [...perfil, ...site];
}
export { prioridades };

const paraTexto = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const paraBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function passar(b: Uint8Array, t: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
}
export async function codificar(d: unknown): Promise<string> {
  return paraTexto(await passar(new TextEncoder().encode(JSON.stringify(d)), new CompressionStream("deflate-raw")));
}
function valido(d: DadosCliente): boolean {
  return d?.v === 1 && [d.nome, d.categoria, d.cidade, d.data, d.quem, d.contato].every((x) => typeof x === "string") && Array.isArray(d.conc) && typeof d.avaliacoes === "number" && !!d.st
    && Object.values(d.st).every((x) => ["ok", "parcial", "ruim", "conferir"].includes(x)) && (d.grade === undefined || gradeValida(d.grade))
    && (d.fatos === undefined || (Array.isArray(d.fatos) && d.fatos.length <= 10 && d.fatos.every((f) => Array.isArray(f) && typeof f[0] === "string" && typeof f[1] === "string"))) && (d.pos === undefined || (Array.isArray(d.pos) && d.pos.every(Number.isInteger))) && (d.demanda === undefined || (typeof d.demanda.total === "number" && typeof d.demanda.cidade === "string" && typeof d.demanda.data === "string" && Array.isArray(d.demanda.top) && d.demanda.top.every((t) => typeof t[0] === "string" && typeof t[1] === "number")));
}
/** Abre um pacote de dados vindo num link (relatório do cliente ou extensão). */
export async function abrirPacote(s: string): Promise<unknown> {
  if (s.length > 40000) throw new Error("link grande demais");
  return JSON.parse(new TextDecoder().decode(await passar(paraBytes(s), new DecompressionStream("deflate-raw"))));
}
export async function decodificar(s: string): Promise<DadosCliente> {
  const d = (await abrirPacote(s)) as DadosCliente;
  if (!valido(d) || (d.antes && !valido(d.antes))) throw new Error("link inválido");
  return d;
}
