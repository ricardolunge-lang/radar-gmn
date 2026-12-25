import { AREAS, num, prioridades, type Item, type Resultado, type Status } from "@/lib/analise";
import { Capa, LISTA } from "./capa";
const ROTULO: Record<Status, string> = { ok: "Certo", parcial: "Melhorar", ruim: "Corrigir", conferir: "Conferir" };
const visto = (i: Item) => i.achado;
const ha = (d: number) => (d === 0 ? "hoje" : d === 1 ? "há 1 dia" : `há ${d} dias`);

export function RelatorioTrabalho({ res, itens, grade }: { grade?: React.ReactNode; res: Resultado; itens: Item[] }) {
  const p = res.perfil, prio = prioridades(itens);
  const outros = res.concorrentes.filter((c) => !c.proprio).slice(0, 5), pos = res.concorrentes.findIndex((c) => c.proprio);
  return (
    <article className="folha">
      <Capa tipo="Plano de trabalho" nome={p.nome} linha={[p.categoria, p.cidade].filter(Boolean).join(" · ")} itens={itens} />
      {grade}
      <section><h2>Por onde começar</h2>{prio.length ? <ol className="prio">{prio.slice(0, 5).map((i) => <li key={i.id}><b>{i.titulo}</b><p>{visto(i)}</p><p className="fazer">{i.acao}</p></li>)}</ol> : <p>Nada a corrigir nos itens vistos.</p>}</section>
      {LISTA.map((a) => { const l = itens.filter((i) => i.area === a); return l.length > 0 && <section key={a}><h2>{AREAS[a].nome}</h2>
        {l.map((i) => <div className="item" key={i.id}><span className={`selo ${i.status}`}>{ROTULO[i.status]}</span><div><b>{i.titulo}</b><p>{visto(i)}</p>{(i.status === "ruim" || i.status === "parcial") && <p className="fazer">{i.acao}</p>}</div></div>)}</section>; })}
      {res.leitura && <Lido l={res.leitura} />}
      {outros.length > 0 && <section><h2>Concorrentes</h2>
        <p className="apoio">{res.consulta ? <>Busca: "{res.consulta}". {pos >= 0 ? `Esta empresa veio em ${pos + 1}º.` : `Esta empresa não veio entre as ${res.concorrentes.length} primeiras.`} A posição é aproximada e muda conforme o lugar de quem busca.</> : "Empresas que o Google mostra junto com esta, em Lugares também pesquisados."}</p>
        <Tabela nome={p.nome} nota={p.nota} avaliacoes={p.avaliacoes} linhas={outros.map((c) => [c.nome, c.nota, c.avaliacoes])} /></section>}
      <footer><p>Dados do perfil: Google Maps, em {new Date().toLocaleDateString("pt-BR")}. A nota é um critério próprio desta análise.</p></footer>
    </article>
  );
}
export function Tabela({ nome, nota, avaliacoes, linhas }: { nome: string; nota: number | null; avaliacoes: number; linhas: [string, number | null, number][] }) {
  const n = (x: number | null) => (x === null ? "sem nota" : num(x));
  return <table><thead><tr><th>Empresa</th><th>Nota</th><th>Avaliações</th></tr></thead><tbody>
    <tr className="eu"><td>{nome}</td><td>{n(nota)}</td><td>{avaliacoes}</td></tr>
    {linhas.map((c, i) => <tr key={i}><td>{c[0]}</td><td>{n(c[1])}</td><td>{c[2]}</td></tr>)}</tbody></table>;
}

function Lido({ l }: { l: NonNullable<Resultado["leitura"]> }) {
  const cr = l.destaque.filter((r) => r.estrelas <= 3);
  return <section className="lido"><h2>O que foi lido no perfil</h2><dl>
    <dt>Categorias</dt><dd>{l.categorias.join(", ") || "Nenhuma"}</dd>
    {!l.parcial && <><dt>Descrição</dt><dd>{l.descricao || "Não tem"}</dd>
    <dt>Serviços</dt><dd>{l.servicos.map((s) => s[0]).join(", ") || "Nenhum"}</dd>
    <dt>Postagens</dt><dd>{l.posts.length ? l.posts.slice(0, 3).map((p, i) => <span key={i}>{p.texto || "Sem texto"} ({ha(p.dias)})</span>) : "Nenhuma"}</dd></>}
    {l.temas.length > 0 && <><dt>Mais citado nas avaliações</dt><dd>{l.temas.map((t) => `${t[0]} (${t[1]})`).join(", ")}</dd></>}
    {l.hist.length === 5 && <><dt>Estrelas</dt><dd>{[5, 4, 3, 2, 1].map((e) => `${e}: ${l.hist[e - 1]}`).join(", ")}</dd></>}
    {cr.length > 0 && <><dt>{l.parcial ? "Críticas recentes" : "Críticas em destaque"}</dt><dd>{cr.map((r, i) => <span key={i}>{r.estrelas} {r.estrelas === 1 ? "estrela" : "estrelas"}, {ha(r.dias)}, {r.respondida ? "respondida" : "sem resposta"}: {r.texto || "sem texto"}</span>)}</dd></>}
  </dl></section>;
}
