import { reais } from "@/lib/precos";
import { simular, type Proposta } from "@/lib/proposta";
const br = (d: string) => d.split("-").reverse().join("/");
export function DocProposta({ p }: { p: Proposta }) {
  const s = simular(p), men = p.tipo === "mensal";
  return <article className="folha">
    <div className="capa"><div className="capa-topo"><span>Proposta de trabalho</span><b>{p.quem}</b></div><h1>{p.nome || "Nome da empresa"}</h1><p>{[p.cidade, br(p.data)].filter(Boolean).join(" · ")}</p></div>
    {p.problemas.length > 0 && <section><h2>O que encontramos</h2><ul className="lista">{p.problemas.map((x) => <li key={x}>{x}</li>)}</ul></section>}
    <section><h2>O que vamos fazer</h2><ul className="lista">{p.entregas.map((x) => <li key={x}>{x}</li>)}</ul></section>
    <section><h2>Como vai funcionar</h2><div className="plano">
      <div><h3>Primeira semana</h3><p>Reunimos as informações e fotos com a empresa e corrigimos o que é básico no perfil.</p></div>
      <div><h3>Primeiro mês</h3><p>Completamos serviços, fotos e textos, e começamos os pedidos de avaliação.</p></div>
      <div><h3>{men ? "Todo mês" : "Na entrega"}</h3><p>{men ? "Cuidamos do perfil, publicamos e mostramos os números no relatório." : "Mostramos o antes e depois e explicamos como manter o perfil em dia."}</p></div></div>
      <p className="apoio nota-ad">A posição no Google depende também da distância de quem busca, dos concorrentes e do próprio Google. Por isso, garantimos o trabalho combinado, não um lugar fixo na busca.</p></section>
    {s && <section><h2>Quanto isso pode valer</h2><table className="conta"><tbody><tr><td>Buscas por mês consideradas</td><td>{p.buscas.toLocaleString("pt-BR")}</td></tr><tr><td>Se {String(p.chamam).replace(".", ",")}% entrarem em contato</td><td>{s.contatos.toLocaleString("pt-BR")} contatos</td></tr><tr><td>E {String(p.compram).replace(".", ",")}% desses comprarem</td><td>{s.clientes.toLocaleString("pt-BR")} clientes</td></tr><tr className="eu"><td>Com venda média de {reais(p.ticket)}</td><td>{reais(s.valor)} por mês</td></tr></tbody></table><p className="apoio nota-ad">Simulação com porcentagens de exemplo, não uma promessa de resultado.</p></section>}
    <section><h2>Investimento</h2><div className="valor">{men ? <>{p.entrada > 0 && <div><span>Implantação, uma vez</span><strong>{reais(p.entrada)}</strong></div>}<div><span>Gestão mensal</span><strong>{reais(p.mensal)}</strong></div></> : <div><span>Trabalho completo, uma vez</span><strong>{reais(p.unico)}</strong></div>}</div>
      {p.ticket > 0 && <p>{(() => { const v = men ? p.mensal : p.unico, n = Math.ceil(v / p.ticket); return `Com venda média de ${reais(p.ticket)}, ${n === 1 ? "1 venda nova" : `${n} vendas novas`}${men ? " por mês" : ""} já ${n === 1 ? "iguala" : "igualam"} esse valor, sem contar os custos da empresa.`; })()}</p>}
      {p.aviso && <p>{p.aviso}</p>}{p.obs && <p className="obs">{p.obs}</p>}<p>Proposta válida até {br(p.validade)}.</p></section>
    <footer><div className="fim"><b>Vamos começar?</b><p>{[p.quem, p.contato].filter(Boolean).join(" · ")}</p></div></footer></article>;
}
