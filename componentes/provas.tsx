import { mediana, num } from "@/lib/analise";
import type { DadosCliente } from "@/lib/link";
import { resumoGrade } from "@/lib/grade";
/** Fatos medidos, lado a lado com os concorrentes. Só entra o que tem dado. */
export function Provas({ d }: { d: DadosCliente }) {
  const mais = d.conc.filter((c) => c[2] > d.avaliacoes).length, med = d.conc.length >= 3 ? mediana(d.conc.map((c) => c[2])) : null;
  const f: [string, string][] = [];
  if (d.pos) f.push(d.pos[0] ? [`${d.pos[0]}º`, `lugar na busca "${d.consulta}", entre ${d.pos[1]} empresas vistas`] : ["Fora", `das ${d.pos[1]} primeiras na busca "${d.consulta}"`]);
  if (d.conc.length >= 3) f.push([`${mais} de ${d.conc.length}`, "concorrentes comparados têm mais avaliações"]);
  if (med !== null && med > d.avaliacoes) f.push([String(med - d.avaliacoes), `avaliações a menos que o concorrente do meio da lista, que tem ${med}`]);
  f.push(...(d.fatos ?? []));
  if (d.grade) { const g = resumoGrade(d.grade); f.push([`${g.top3} de ${g.total}`, "pontos da cidade em que a empresa aparece entre as 3 primeiras"]); }
  if (d.demanda) f.push([d.demanda.total.toLocaleString("pt-BR"), `buscas por mês pelos serviços do nicho em ${d.demanda.cidade}`]);
  const barras = [{ n: d.nome, v: d.avaliacoes, nota: d.nota, eu: true }, ...d.conc.filter((c) => c[0]).slice(0, 5).map((c) => ({ n: c[0], v: c[2], nota: c[1], eu: false }))].sort((a, b) => b.v - a.v), max = Math.max(1, ...barras.map((b) => b.v));
  if (!f.length && barras.length < 2) return null;
  return <section><h2>A situação em números</h2>
    {f.length > 0 && <dl className="fatos">{f.map(([n, t]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}</dl>}
    {barras.length > 1 && <div className="barrasv" role="img" aria-label={barras.map((b) => `${b.n}: ${b.v} avaliações`).join("; ")}><h3>Avaliações no Google</h3>{barras.map((b, i) => <div key={i} className={b.eu ? "eu" : ""}><span>{b.n}</span><i><em style={{ width: `${Math.max(1, (100 * b.v) / max)}%` }} /></i><b>{b.v}</b><small>{b.nota === null ? "sem nota" : `nota ${num(b.nota)}`}</small></div>)}<p className="apoio nota-ad">{d.consulta ? `Empresas que o Google mostra na busca "${d.consulta}".` : "Empresas que o Google mostra junto com esta."}</p></div>}
    {d.demanda && <div className="barrasv"><h3>O que as pessoas pesquisam</h3>{d.demanda.top.map(([t, v]) => <div key={t}><span>{t}</span><i><em style={{ width: `${(100 * v) / d.demanda!.top[0][1]}%` }} /></i><b>{v.toLocaleString("pt-BR")}</b><small>por mês</small></div>)}<p className="apoio nota-ad">Média mensal do Planejador de palavras-chave do Google, consultada em {d.demanda.data.split("-").reverse().join("/")}. A mesma pessoa pode pesquisar mais de uma vez.</p></div>}
  </section>;
}
