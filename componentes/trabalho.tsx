import { AREAS, num, prioridades, type Item, type Resultado, type Status } from "@/lib/analise";
import { Capa, LISTA } from "./capa";
const ROTULO: Record<Status, string> = { ok: "Certo", parcial: "Melhorar", ruim: "Corrigir", conferir: "Conferir" };
const visto = (i: Item) => (i.manual && i.status !== "conferir" ? "Conferido à mão no perfil." : i.achado);

export function RelatorioTrabalho({ res, itens, marcar, grade }: { grade?: React.ReactNode; res: Resultado; itens: Item[]; marcar: (id: string, s: Status) => void }) {
  const p = res.perfil, prio = prioridades(itens), manuais = itens.filter((i) => i.manual);
  const outros = res.concorrentes.filter((c) => !c.proprio).slice(0, 5), pos = res.concorrentes.findIndex((c) => c.proprio);
  return (
    <article className="folha">
      <Capa tipo="Plano de trabalho" nome={p.nome} linha={[p.categoria, p.cidade].filter(Boolean).join(" · ")} itens={itens} />
      {manuais.length > 0 && <section className="nao-imprime"><h2>Confira no perfil e marque</h2>
        <p className="apoio">A busca do Google não entrega esses itens. Leva uns dois minutos. {p.mapsUrl && <a href={p.mapsUrl} target="_blank" rel="noreferrer">Abrir o perfil</a>}</p>
        {manuais.map((i) => <div className="manual" key={i.id}><div><b>{i.titulo}</b><small>{i.achado}</small></div>
          <div className="simnao" role="group" aria-label={i.titulo}><button type="button" aria-pressed={i.status === "ok"} onClick={() => marcar(i.id, "ok")}>Tem</button><button type="button" aria-pressed={i.status === "ruim"} onClick={() => marcar(i.id, "ruim")}>Não tem</button></div></div>)}
      </section>}
      {grade}
      <section><h2>Por onde começar</h2>{prio.length ? <ol className="prio">{prio.slice(0, 5).map((i) => <li key={i.id}><b>{i.titulo}</b><p>{visto(i)}</p><p className="fazer">{i.acao}</p></li>)}</ol> : <p>Nada a corrigir nos itens vistos.</p>}</section>
      {LISTA.map((a) => { const l = itens.filter((i) => i.area === a); return l.length > 0 && <section key={a}><h2>{AREAS[a].nome}</h2>
        {l.map((i) => <div className="item" key={i.id}><span className={`selo ${i.status}`}>{ROTULO[i.status]}</span><div><b>{i.titulo}</b><p>{visto(i)}</p>{(i.status === "ruim" || i.status === "parcial") && <p className="fazer">{i.acao}</p>}</div></div>)}</section>; })}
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
