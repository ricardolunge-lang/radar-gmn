// Robô de prospecção: todo dia separa as empresas novas do nicho e da cidade, com o diagnóstico do Google e do site.
// Aqui ficam só as regras. Quem busca, lê os sites e grava é lib/robodia.ts.
import { ehRede, itensPerfil, mediana, notaArea, simples, type Concorrente, type Perfil } from "./analise";
import { lerEndereco } from "./externo";
import { abordagem, type LeadNovo } from "./leads";
import { bairros, daCidade, faltaSite, fraquezas, perfilFraco, type Achado } from "./prospectar";
import type { ResumoSite } from "./site";
import { doRamo } from "./termos";

export type Alvo = { nicho: string; cidade: string; todos: Achado[]; feitos: string[]; fim: boolean };
export type Motivo = "Sem site" | "Google fraco" | "Site fraco";
export type Ficha = { id: string; nome: string; nicho: string; cidade: string; dia: string; url: string; tel: string; nota: number | null; avaliacoes: number; endereco: string; categoria: string; motivos: Motivo[]; google: { nota: number | null; falhas: string[] }; site: ResumoSite; gancho: string };
export type Robo = { ligado: boolean; porDia: number; alvos: Alvo[]; lista: Ficha[]; vistos: string[]; fones: string[]; dia: string; rodando: number; ultimo: { em: string; novos: number; consultas: number; recado: string } | null; gasto: { mes: string; n: number } };
/** O que a tela recebe: sem o estoque nem a memória de quem já passou. */
export type RoboTela = Pick<Robo, "ligado" | "porDia" | "lista" | "ultimo" | "gasto"> & { alvos: { nicho: string; cidade: string; faltam: number; fim: boolean }[]; rodando: boolean; serper: boolean; aparelhos: number };

export const novoAlvo = (nicho: string, cidade: string): Alvo => ({ nicho: nicho.trim().slice(0, 80), cidade: cidade.trim().slice(0, 80), todos: [], feitos: [], fim: false });
export const INICIAL: Robo = { ligado: true, porDia: 10, alvos: [novoAlvo("Médico", "Barra Velha, SC")], lista: [], vistos: [], fones: [], dia: "", rodando: 0, ultimo: null, gasto: { mes: "", n: 0 } };
/** Com tanta gente parada na lista, buscar mais só gastaria consulta. */
export const PARADOS = 30;
/** Cada lista do Google custa 3 consultas do Serper. */
export const CUSTO = 3;
const LISTAS_POR_DIA = 3, SITES_POR_DIA = 12, JUNTOS = 6, SITE_BOM = 75;
export const diaDe = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export const foneDe = (t: string) => { const d = t.replace(/\D/g, "").replace(/^0+/, ""); return d.length > 11 && d.startsWith("55") ? d.slice(2) : d; };
const PUBLICO = /\b(ubs|upa|esf|caps|samu|sus)\b|unidade basica|posto (medico|de saude)|pronto (atendimento|socorro)|municipal|municipio|prefeitura|secretaria|policlinica publica|saude da familia/;
/** Posto de saúde e outros órgãos públicos não compram site. */
export const ehPublico = (a: Pick<Achado, "nome" | "categoria" | "categorias">) => [a.nome, ...(a.categorias ?? [a.categoria ?? ""])].some((t) => PUBLICO.test(simples(t)));

const ramo = (a: Achado) => ({ nome: a.nome, categorias: a.categorias ?? [a.categoria ?? ""] });
const doAlvo = (v: Alvo) => doRamo(daCidade(v.todos, v.cidade), v.nicho, ramo, v.todos.slice(0, 20));
/** Quem ainda não passou pelo robô, não está no funil e não divide telefone com quem já apareceu. */
function livres(v: Alvo, vistos: Set<string>, fones: Set<string>): Achado[] {
  const agora = new Set<string>();
  return doAlvo(v).filter((a) => {
    const f = foneDe(a.tel); if (vistos.has(a.id) || ehPublico(a) || (f && (fones.has(f) || agora.has(f)))) return false;
    if (f) agora.add(f); return true;
  });
}
function perfilDe(a: Achado): Perfil {
  return { id: a.id, nome: a.nome, categoria: a.categoria ?? "", tipo: "x", endereco: a.endereco, ...lerEndereco(a.endereco), telefone: a.tel || null, site: a.link || null, nota: a.nota, avaliacoes: a.avaliacoes, fotos: a.fotos, temHorario: a.horario, aberto: true, ultimaAvaliacao: null, mapsUrl: a.url, lat: a.lat, lng: a.lng };
}
const siteFraco = (s: ResumoSite) => s.estado === "fora" || (s.estado === "lido" && s.nota! < SITE_BOM);
/** Monta a ficha com os dois diagnósticos. null quando a empresa já está bem nos dois. */
export function fazerFicha(a: Achado, v: Alvo, site: ResumoSite, dia: string): Ficha | null {
  const todos = doAlvo(v), falta = faltaSite(a), fracos = fraquezas(a, mediana(todos.map((x) => x.avaliacoes)) ?? 0).sort((x, y) => y[0] - x[0]);
  const motivos: Motivo[] = [...(falta.length ? ["Sem site" as const] : []), ...(perfilFraco(fracos) ? ["Google fraco" as const] : []), ...(siteFraco(site) ? ["Site fraco" as const] : [])];
  if (!motivos.length) return null;
  const conc: Concorrente[] = todos.filter((x) => x.id !== a.id).slice(0, 20).map((x) => ({ id: x.id, nome: x.nome, nota: x.nota, avaliacoes: x.avaliacoes, proprio: false }));
  const ganchos = [...falta.map((x) => x[2]), ...(site.estado === "fora" ? ["o site não está abrindo"] : siteFraco(site) ? ["o site tem pontos que dá para melhorar"] : []), ...fracos.map((x) => x[2])];
  return { id: a.id, nome: a.nome.slice(0, 200), nicho: v.nicho, cidade: v.cidade, dia, url: a.url, tel: a.tel.slice(0, 40), nota: a.nota, avaliacoes: a.avaliacoes, endereco: a.endereco.slice(0, 300), categoria: (a.categoria ?? "").slice(0, 100), motivos,
    google: { nota: notaArea(itensPerfil(perfilDe(a), conc), "perfil"), falhas: fracos.map((x) => x[1]) }, site, gancho: ganchos.slice(0, 2).join(" e ") };
}
/** Sem site: oferece a prévia, que já está pronta. Nos outros casos vale a abordagem de sempre. */
export function mensagem(f: Pick<Ficha, "nome" | "gancho" | "site">): string {
  if (!["sem", "rede", "fora"].includes(f.site.estado)) return abordagem(f.nome, f.gancho).replace("o perfil da ", "o perfil de ");
  return `Oi, tudo bem? Sou o Ricardo, da Braza Labz, aqui de Barra Velha. Vi o perfil de ${f.nome} no Google e notei que ${f.gancho}. Montei uma prévia de como o site pode ficar, sem compromisso. Posso te mandar o link?`;
}
export function paraLead(f: Ficha): LeadNovo {
  const falhas = [...(f.motivos.includes("Sem site") ? [f.site.estado === "rede" ? "O link do perfil leva para rede social ou WhatsApp, não para um site" : "Não tem site no perfil"] : []), ...(f.site.estado === "fora" ? ["O site não está abrindo"] : []), ...f.google.falhas, ...f.site.falhas];
  return { id: f.id, nome: f.nome, nicho: `${f.nicho} ${f.cidade}`.slice(0, 100), url: f.url, tel: f.tel, nota: f.nota, avaliacoes: f.avaliacoes, site: !f.motivos.includes("Sem site"), falhas: falhas.slice(0, 8).map((x) => x.slice(0, 200)), gancho: f.gancho.slice(0, 300), endereco: f.endereco, categoria: f.categoria };
}

type Fontes = { buscar: (termo: string) => Promise<Achado[]>; lerSite: (link: string, p: Perfil) => Promise<ResumoSite>; tempo?: () => boolean };
type Dia = { alvos: Alvo[]; novas: Ficha[]; vistos: string[]; fones: string[]; consultas: number; erro: string };
/**
 * O trabalho de um dia. Usa primeiro quem já foi achado e só busca no Google quando falta gente.
 * Quando um alvo acaba, passa para o próximo. fora e fonesFora: quem já está no funil ou no quadro.
 */
export async function trabalhar(r: Robo, fora: string[], fonesFora: string[], dia: string, { buscar, lerSite, tempo = () => true }: Fontes): Promise<Dia> {
  const vistos = new Set([...r.vistos, ...r.lista.map((x) => x.id), ...fora]), fones = new Set([...r.fones, ...r.lista.map((x) => foneDe(x.tel)), ...fonesFora.map(foneDe)].filter(Boolean));
  const d: Dia = { alvos: r.alvos.map((v) => ({ ...v })), novas: [], vistos: [], fones: [], consultas: 0, erro: "" };
  let listas = 0, sites = 0;
  const passou = (a: Achado) => { vistos.add(a.id); d.vistos.push(a.id); const f = foneDe(a.tel); if (f) { fones.add(f); d.fones.push(f); } };
  const lerVarios = async (l: Achado[]) => {
    const m = new Map<string, ResumoSite>(), fila = [...l];
    await Promise.all(Array.from({ length: JUNTOS }, async () => { for (let a = fila.shift(); a && tempo(); a = fila.shift()) m.set(a.id, await lerSite(a.link, perfilDe(a))); }));
    return m;
  };
  for (const v of d.alvos) {
    while (d.novas.length < r.porDia) {
      const med = mediana(doAlvo(v).map((a) => a.avaliacoes)) ?? 0, l = livres(v, vistos, fones);
      const peso = (a: Achado) => (faltaSite(a).length ? 2 : perfilFraco(fraquezas(a, med)) ? 1 : 0);
      // quem tem telefone vem antes; depois quem não tem site, e entre eles o de mais movimento
      const certos = l.filter((a) => peso(a) > 0).sort((a, b) => Number(Boolean(b.tel)) - Number(Boolean(a.tel)) || peso(b) - peso(a) || b.avaliacoes - a.avaliacoes).slice(0, r.porDia - d.novas.length);
      if (certos.length) {
        const s = await lerVarios(certos.filter((a) => a.link && !ehRede(a.link)));
        for (const a of certos) {
          const site: ResumoSite = s.get(a.id) ?? (!a.link ? { estado: "sem", url: "", falhas: [] } : ehRede(a.link) ? { estado: "rede", url: a.link, falhas: [] } : { estado: "nao-lido", url: a.link, falhas: [], aviso: "Não deu tempo de ler o site. Abra o relatório para ver." });
          const f = fazerFicha(a, v, site, dia); passou(a); if (f) d.novas.push(f);
        }
        continue;
      }
      if (!v.fim) {
        if (listas >= LISTAS_POR_DIA || !tempo()) return d;
        const b = v.feitos.length ? bairros(v.todos, v.cidade).find((x) => !v.feitos.includes(x)) : ""; if (b === undefined) { v.fim = true; continue; }
        let achados: Achado[]; try { achados = await buscar(b ? `${v.nicho} em ${b}, ${v.cidade}` : `${v.nicho} em ${v.cidade}`); } catch (e) { d.erro = (e as Error).message; return d; }
        listas++; d.consultas += CUSTO; if (!v.feitos.length && achados.length < 15) v.fim = true; // cidade pequena: a primeira lista já mostrou todas
        v.feitos = [...v.feitos, b]; v.todos = [...new Map([...v.todos, ...achados].map((a) => [a.id, a])).values()].slice(0, 400); continue;
      }
      // sobrou só quem tem site e perfil bons à primeira vista: entra quem tem o site fraco
      const talvez = l.filter((a) => a.link).slice(0, SITES_POR_DIA - sites); if (!talvez.length) break;
      sites += talvez.length; const s = await lerVarios(talvez);
      for (const a of talvez) {
        const lido = s.get(a.id); if (!lido) continue; // sem tempo hoje, fica para amanhã
        const f = fazerFicha(a, v, lido, dia); if (f && d.novas.length >= r.porDia) continue; // já deu a conta do dia
        passou(a); if (f) d.novas.push(f);
      }
      if (sites >= SITES_POR_DIA || !tempo()) break;
    }
    if (d.novas.length >= r.porDia) break;
  }
  return d;
}
/** Quantas do alvo ainda podem sair, sem buscar de novo. */
export function restantes(v: Alvo, r: Robo, fora: string[] = [], fonesFora: string[] = []): number {
  return livres(v, new Set([...r.vistos, ...r.lista.map((x) => x.id), ...fora]), new Set([...r.fones, ...r.lista.map((x) => foneDe(x.tel)), ...fonesFora.map(foneDe)].filter(Boolean))).length;
}
/** Troca nicho e cidade sem perder o que já foi achado nos alvos que continuam. */
export function trocarAlvos(atuais: Alvo[], novos: { nicho: string; cidade: string }[]): Alvo[] {
  const k = (v: { nicho: string; cidade: string }) => simples(`${v.nicho}|${v.cidade}`).trim(), m = new Map(novos.map((n) => novoAlvo(n.nicho, n.cidade)).filter((n) => n.nicho && n.cidade).map((n) => [k(n), n]));
  return [...m].slice(0, 20).map(([c, n]) => atuais.find((a) => k(a) === c) ?? n);
}
export function recadoDoDia(novas: number, acabou: boolean, erro: string): string {
  const t = novas ? `${novas} ${novas === 1 ? "empresa nova" : "empresas novas"} na lista.` : "Nenhuma empresa nova hoje.";
  return [t, erro, acabou ? "O nicho e a cidade escolhidos acabaram. Ponha outros para o robô continuar." : ""].filter(Boolean).join(" ");
}
