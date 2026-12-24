import { AREAS, notaArea, notaGeral, prioridades, type Area } from "@/lib/analise";
import { itensDoCliente, type DadosCliente } from "@/lib/link";
import { PRAZOS, SUGESTAO, type Prazo } from "@/lib/textos";
import { AntesDepois, Posicoes } from "./antesdepois";
import { Capa, LISTA } from "./capa";
import { Tabela } from "./trabalho";

const SOBRE: Record<Area, string> = {
  perfil: "É a ficha que aparece no Google e no Maps quando alguém procura a empresa ou o serviço. Muitas vezes é o primeiro contato do cliente.",
  site: "É onde a pessoa confirma se a empresa faz o que ela precisa e decide se vai chamar.",
  ia: "Cada vez mais gente pede indicação ao ChatGPT, ao Gemini e a outras ferramentas de IA. Aqui vemos se elas conseguem ler e entender o site da empresa.",
};
const faixa = (n: number) => (n >= 80 ? "A presença da empresa está muito boa" : n >= 60 ? "A base é boa e há espaço para crescer" : n >= 40 ? "A presença da empresa precisa de atenção" : "A presença da empresa precisa de ajustes importantes");

export function RelatorioCliente({ d, logo }: { d: DadosCliente; logo?: string }) {
  const itens = itensDoCliente(d), prio = prioridades(itens), geral = notaGeral(itens);
  const q = (s: string) => itens.filter((i) => i.status === s).length;
  const notas = LISTA.map((a) => [a, notaArea(itens, a)] as const).filter((x): x is readonly [Area, number] => x[1] !== null);
  const menor = notas.length > 1 ? notas.reduce((a, b) => (b[1] < a[1] ? b : a)) : null;
  const linhas = d.conc.filter((c) => c[0]).slice(0, 5), data = d.data.split("-").reverse().join("/");
  return (
    <article className="folha cliente">
      <Capa tipo="Análise da presença no Google" nome={d.nome} linha={[d.categoria, d.cidade].filter(Boolean).join(" · ")} itens={itens} marca={d.quem} logo={logo} />
      <section><h2>{faixa(geral)}</h2>
        <p>Dos {q("ok") + q("parcial") + q("ruim")} itens analisados, {q("ok")} {q("ok") === 1 ? "está certo" : "estão certos"}, {q("parcial")} {q("parcial") === 1 ? "pode" : "podem"} melhorar e {q("ruim")} {q("ruim") === 1 ? "precisa" : "precisam"} de correção.{menor && menor[1] < 80 && ` A parte com menor nota é ${AREAS[menor[0]].nome.toLowerCase().replace("google", "Google").replace("por ia", "por IA")}, com ${menor[1]} de 100.`}</p></section>
      {prio.length > 0 && <section><h2>O que resolver primeiro</h2><ol className="prio">{prio.slice(0, 3).map((i) => <li key={i.id}><b>{i.cliente.titulo}</b><p>{i.cliente.causa}</p></li>)}</ol></section>}
      <AntesDepois d={d} />
      <Posicoes d={d} />
      {linhas.length > 0 && <section><h2>Comparação com outras empresas</h2><p className="apoio">{d.consulta ? <>Empresas que o Google mostra na busca "{d.consulta}".</> : "Empresas que o Google mostra junto com esta."}</p>
        <Tabela nome={d.nome} nota={d.nota} avaliacoes={d.avaliacoes} linhas={linhas} /></section>}
      {LISTA.map((a) => {
        const n = notaArea(itens, a), ruins = prio.filter((i) => i.area === a), bons = itens.filter((i) => i.area === a && i.status === "ok" && i.bom);
        if (n === null && a === "ia") return null;
        return <section key={a} className="area"><div className="area-topo"><h2>{AREAS[a].nome}</h2>{n !== null && <span>{n} de 100</span>}</div><p className="apoio">{SOBRE[a]}</p>
          {n === null && (d.situacao === "erro" ? <p>Não foi possível ler o site no dia da análise, então ele ficou fora da nota.</p>
            : <div className="ponto"><h3>Não encontramos um site próprio ligado ao perfil</h3><p>Sem site, a empresa depende só do perfil e das redes sociais para explicar o que faz. As ferramentas de IA também ficam com menos informação para indicar a empresa.</p><p className="sugestao"><b>Sugestão:</b> começar por uma página simples, com serviços, fotos reais, cidade, dúvidas comuns e botão de WhatsApp.</p></div>)}
          {ruins.map((i) => <div className="ponto" key={i.id}><h3>{i.cliente.titulo}</h3><p>{i.cliente.causa}</p><p className="sugestao"><b>Sugestão:</b> {SUGESTAO[i.id]?.[0]}</p></div>)}
          {bons.length > 0 && <div className="certo"><h3>O que já está certo</h3><ul className="bons">{bons.map((i) => <li key={i.id}>{i.bom}</li>)}</ul></div>}
        </section>;
      })}
      {prio.length > 0 && <section><h2>Plano de ação sugerido</h2><p className="apoio">Começa pelo que é rápido de fazer e termina no que depende de rotina.</p>
        <div className="plano">{(Object.keys(PRAZOS) as Prazo[]).map((z) => { const l = prio.filter((i) => SUGESTAO[i.id]?.[1] === z); return l.length > 0 && <div key={z}><h3>{PRAZOS[z]}</h3><ul>{l.map((i) => <li key={i.id}>{i.titulo}</li>)}</ul></div>; })}</div></section>}
      <footer>{(d.quem || d.contato) && <div className="fim"><b>Quer ajuda para colocar em prática?</b><p>{[d.quem, d.contato].filter(Boolean).join(" · ")}</p></div>}
        <p>Análise feita em {data}, com dados do Google Maps e a leitura das páginas públicas do site. A nota é um critério próprio desta análise, não é uma nota do Google.</p></footer>
    </article>
  );
}
