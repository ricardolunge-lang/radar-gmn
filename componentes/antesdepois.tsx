import { AREAS, notaArea, notaGeral, num, prioridades } from "@/lib/analise";
import { itensDoCliente, type DadosCliente } from "@/lib/link";
import { resumoGrade } from "@/lib/grade";
import { DEPOIS } from "@/lib/textos";
import { LISTA } from "./capa";
import { GradeVista, Legenda } from "./grade";
export const dataBr = (d: string) => d.split("-").reverse().join("/");

/** Só compara posições medidas em dias diferentes, com a mesma busca e a mesma distância. */
function gradesComparaveis(d: DadosCliente) {
  const a = d.antes?.grade, b = d.grade;
  return a && b && a.termo === b.termo && a.espaco === b.espaco && a.data !== b.data ? [a, b] : null;
}
/** Com uma análise anterior mostra a evolução medida; sem ela, mostra hoje e o objetivo do plano. */
export function AntesDepois({ d }: { d: DadosCliente }) {
  const agora = itensDoCliente(d);
  if (!d.antes) {
    const p = prioridades(agora).slice(0, 7);
    return p.length ? <section><h2>Antes e depois</h2><p className="apoio">Como está hoje e onde o plano quer chegar.</p>
      <table className="ad"><thead><tr><th>Hoje</th><th>Depois do plano</th></tr></thead><tbody>{p.map((i) => <tr key={i.id}><td>{i.cliente.titulo}</td><td>{DEPOIS[i.id] ?? i.bom}</td></tr>)}</tbody></table>
      <p className="apoio nota-ad">O depois é o objetivo do trabalho, não uma promessa de posição no Google.</p></section> : null;
  }
  const a = d.antes, antes = itensDoCliente(a), n = (x: number | null) => (x === null ? "sem dado" : String(x));
  const linhas: [string, string, string][] = [["Nota geral", n(notaGeral(antes)), n(notaGeral(agora))], ...LISTA.map((k): [string, string, string] => [AREAS[k].nome, n(notaArea(antes, k)), n(notaArea(agora, k))]).filter((l) => l[1] !== l[2] || l[1] !== "sem dado"),
    ["Avaliações no Google", String(a.avaliacoes), String(d.avaliacoes)], ["Nota no Google", a.nota === null ? "sem nota" : num(a.nota), d.nota === null ? "sem nota" : num(d.nota)]];
  const g = gradesComparaveis(d);
  if (g) linhas.push(["Pontos da cidade entre os 3 primeiros", String(resumoGrade(g[0]).top3), String(resumoGrade(g[1]).top3)]);
  const mudou = agora.filter((i) => i.status === "ok" && i.bom && ["ruim", "parcial"].includes(a.st[i.id] ?? ""));
  return <section><h2>Antes e depois</h2><p className="apoio">Comparação entre a análise de {dataBr(a.data)} e a de {dataBr(d.data)}.</p>
    <table className="evolucao"><thead><tr><th>O que medimos</th><th>Antes</th><th>Agora</th></tr></thead><tbody>{linhas.map((l) => <tr key={l[0]}><td>{l[0]}</td><td>{l[1]}</td><td><b>{l[2]}</b></td></tr>)}</tbody></table>
    {mudou.length > 0 && <div className="certo"><h3>O que foi corrigido</h3><ul className="bons">{mudou.map((i) => <li key={i.id}>{i.bom}</li>)}</ul></div>}
    {g && <><h3 className="sub">Posição na busca "{g[1].termo}"</h3><div className="grades"><GradeVista g={g[0]} titulo={`Antes, em ${dataBr(g[0].data)}`} /><GradeVista g={g[1]} titulo={`Agora, em ${dataBr(g[1].data)}`} /></div><Legenda /><p className="apoio nota-ad">Medição aproximada. O resultado de cada pessoa muda com o lugar, o horário e o histórico de buscas.</p></>}
  </section>;
}
export function Posicoes({ d }: { d: DadosCliente }) {
  if (!d.grade || gradesComparaveis(d)) return null; // já aparece no antes e depois
  return <section><h2>Posição em pontos da cidade</h2><p className="apoio">Em que lugar a empresa aparece para quem procura "{d.grade.termo}" em cada ponto.</p>
    <GradeVista g={d.grade} /><Legenda />
    <p className="apoio nota-ad">Medição aproximada, de {dataBr(d.grade.data)}. O resultado de cada pessoa muda com o lugar, o horário e o histórico de buscas.</p></section>;
}
