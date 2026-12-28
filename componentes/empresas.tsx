"use client";
import { useRef, useState } from "react";
import { ehRede, mediana, num, type Candidato } from "@/lib/analise";
import { api } from "@/lib/api";
import { fraquezas, perfilFraco, type Achado } from "@/lib/prospectar";
import type { ResumoSite } from "@/lib/site";
import { BotaoPrevia } from "./previa";

type Leitura = ResumoSite | "lendo";
type Alvo = Pick<Achado, "id" | "nome" | "endereco" | "tel" | "link" | "categoria">;
const JUNTOS = 4;
/** Lê os sites da lista, quatro por vez, e vai mostrando conforme chegam. */
export function usarSites() {
  const [sites, setSites] = useState<Record<string, Leitura>>({});
  const pedidos = useRef(new Set<string>());
  async function lerSites(l: Alvo[]) {
    const por = (id: string, x: Leitura) => setSites((s) => ({ ...s, [id]: x }));
    const fila: Alvo[] = [];
    for (const a of l) {
      if (pedidos.current.has(a.id)) continue;
      if (!a.link) por(a.id, { estado: "sem", url: "", falhas: [] });
      else if (ehRede(a.link)) por(a.id, { estado: "rede", url: a.link, falhas: [] });
      else { pedidos.current.add(a.id); por(a.id, "lendo"); fila.push(a); }
    }
    await Promise.all(Array.from({ length: JUNTOS }, async () => {
      for (let a = fila.shift(); a; a = fila.shift()) {
        const { id, nome, endereco, tel, link, categoria } = a;
        try { por(id, await api<ResumoSite>("/api/site", { nome, endereco, tel, link, categoria })); }
        catch (e) { pedidos.current.delete(id); por(id, { estado: "nao-lido", url: link, falhas: [], aviso: (e as Error).message }); }
      }
    }));
  }
  return { sites, lerSites };
}
const BOM = 75, MEDIO = 50;
const fraco = (s?: Leitura) => !!s && s !== "lendo" && (s.estado === "fora" || (s.estado === "lido" && s.nota! < BOM));
const semSite = (s?: Leitura) => !!s && s !== "lendo" && (s.estado === "sem" || s.estado === "rede");
const web = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined);

/** Situação do site ou da página de vendas, em uma ou duas linhas. */
export function SiteDe({ s }: { s: Leitura }) {
  if (s === "lendo") return <span className="situacao"><span className="score neutro">Lendo o site…</span></span>;
  const [cor, titulo] = s.estado === "sem" ? ["baixo", "Sem site"] : s.estado === "rede" ? ["baixo", "Só rede social ou WhatsApp"] : s.estado === "fora" ? ["baixo", "Site fora do ar"] : s.estado === "nao-lido" ? ["neutro", "Site não lido"]
    : [s.nota! < MEDIO ? "baixo" : s.nota! < BOM ? "medio" : "alto", `Site: ${s.nota} de 100`];
  return <span className="situacao"><span className={`score ${cor}`}>{titulo}</span>{s.tipo && <span>{s.tipo}</span>}
    {s.falhas.length > 0 && <span className="motivo">{s.falhas.join(". ")}.</span>}{s.aviso && <span>{s.aviso}</span>}</span>;
}

const FILTROS = { todas: "Todas", sem: "Sem site", fraco: "Site fraco", gmn: "Google fraco" } as const;
type Filtro = keyof typeof FILTROS;
type Props = { lista: Candidato[]; sites: Record<string, Leitura>; ocupado: boolean; abrir: (id: string) => void; mais?: string; buscarMais: () => void; aviso: string };
/** Resultado da busca com várias empresas: Google e site de cada uma, lado a lado. */
export function ListaEmpresas({ lista, sites, ocupado, abrir, mais, buscarMais, aviso }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const med = mediana(lista.flatMap((c) => (c.achado ? [c.achado.avaliacoes] : []))) ?? 0;
  const linhas = lista.map((c) => ({ c, s: sites[c.id], p: c.achado ? fraquezas(c.achado, med) : [] }));
  const passa: Record<Filtro, (x: (typeof linhas)[number]) => boolean> = { todas: () => true, sem: (x) => semSite(x.s), fraco: (x) => fraco(x.s), gmn: (x) => perfilFraco(x.p) };
  const completa = lista.some((c) => c.achado), lendo = linhas.filter((x) => x.s === "lendo").length, vis = linhas.filter(passa[filtro]);
  return <section className="escolha nao-imprime"><h2>{completa ? `${lista.length} empresas encontradas` : "Qual delas?"}</h2>
    {completa && <><p className="dica" aria-live="polite">{lendo ? `Lendo os sites: faltam ${lendo}.` : "Sites conferidos."} A ordem é a da lista do Google, não a posição no mapa.</p>
      <div className="filtro" role="group" aria-label="Mostrar">{(Object.keys(FILTROS) as Filtro[]).map((f) => <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{FILTROS[f]} <span>{linhas.filter(passa[f]).length}</span></button>)}</div></>}
    {!vis.length && <p className="aviso">Nenhuma empresa neste filtro{lendo ? " até agora" : ""}.</p>}
    {vis.map(({ c, s, p }) => { const a = c.achado; if (!a) return <button key={c.id} type="button" className="so-nome" disabled={ocupado} onClick={() => abrir(c.id)}><b>{c.nome}</b><small>{[c.categoria, c.endereco].filter(Boolean).join(" · ")}</small></button>;
      const url = s && s !== "lendo" ? web(s.url) : web(a.link);
      return <article key={c.id} className="empresa"><div><h3>{c.nome}</h3><small>{[c.categoria, c.endereco].filter(Boolean).join(" · ")}</small>
        <dl><dt>Google</dt><dd><span className="situacao"><span className={`score ${perfilFraco(p) ? "baixo" : p.length ? "medio" : "alto"}`}>{a.nota === null ? "Sem nota" : `Nota ${num(a.nota)}`}, {a.avaliacoes} {a.avaliacoes === 1 ? "avaliação" : "avaliações"}</span>{p.length > 0 && <span className="motivo">{p.map((x) => x[1]).join(". ")}.</span>}</span></dd>
          <dt>Site</dt><dd>{s && <SiteDe s={s} />}</dd></dl></div>
        <div className="abrir"><button type="button" disabled={ocupado} onClick={() => abrir(c.id)}>Relatório completo</button><BotaoPrevia className="btn ghost" de={{ ...a, categoria: a.categoria || c.categoria }} />{url && <a href={url} target="_blank" rel="noreferrer">{s !== "lendo" && s?.estado === "rede" ? "Abrir o link" : "Abrir o site"}</a>}{web(a.url) && <a href={a.url} target="_blank" rel="noreferrer">Ver no Maps</a>}</div></article>; })}
    {(mais || aviso) && <div className="mais">{mais && <button type="button" className="btn ghost" disabled={ocupado} onClick={buscarMais}>{ocupado ? "Aguarde…" : `Buscar mais em ${mais}`}</button>}{aviso && <p className="dica" aria-live="polite">{aviso}</p>}</div>}
  </section>;
}
