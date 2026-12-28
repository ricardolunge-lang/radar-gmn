"use client";
import { useEffect, useState } from "react";
import { num } from "@/lib/analise";
import { codificar } from "@/lib/link";
import { contatoDe, CORES, montarPrevia, type Origem, type Previa } from "@/lib/previa";

/** Link que já sai pronto, para abrir em outra aba sem o navegador bloquear. */
export function BotaoPrevia({ de, className }: { de: Origem; className?: string }) {
  const [href, setHref] = useState(""), pacote = JSON.stringify(montarPrevia(de));
  useEffect(() => { let vale = true; codificar(JSON.parse(pacote)).then((h) => { if (vale) setHref(`/previa?ajustar#${h}`); }); return () => { vale = false; }; }, [pacote]);
  return <a className={className} href={href || undefined} target="_blank">Prévia do site</a>;
}
/** Fotos escuras ocupam a tela toda, com o texto por cima. As claras ficam ao lado do texto. */
const INTEIRA = new Set<Previa["foto"]>(["barbearia", "comida", "auto", "obra", "academia", "hospedagem"]);

export function SitePrevia({ p }: { p: Previa }) {
  const c = contatoDe(p.tel), acao = c.tipo === "fone" ? "Ligar agora" : "Chamar no WhatsApp", href = c.href || "#contato", fora = c.tipo === "zap" ? { target: "_blank", rel: "noreferrer" } : {};
  const nota = p.nota !== null && p.nota >= 4 && p.avaliacoes > 0, tipo = !p.foto ? "sem-foto" : INTEIRA.has(p.foto) ? "inteira" : "dividida";
  const Botao = () => <a className="pv-botao" href={href} {...fora}>{acao}</a>;
  return <div className={`pv ${p.letra}`} style={{ "--cor": CORES[p.cor] } as React.CSSProperties}>
    <p className="pv-aviso">Prévia de site para {p.nome}, feita pela {p.quem}. Fotos, textos e serviços são exemplos e podem ser trocados.</p>
    <div className={`pv-abre ${tipo}`}>
      {p.foto && <img src={`/previa/${p.foto}.webp`} alt="" fetchPriority="high" />}
      <div className="pv-topo"><span className="pv-nome">{p.nome}</span><nav aria-label="Partes do site"><a href="#servicos">Serviços</a>{p.sobre && <a href="#sobre">Sobre</a>}<a href="#contato">Contato</a></nav></div>
      <div className="pv-chamada"><h1>{p.titulo}</h1><p>{p.texto}</p>
        <div className="pv-linha"><Botao />{nota && <span className="pv-nota"><b>{num(p.nota!)}</b> no Google, com {p.avaliacoes} {p.avaliacoes === 1 ? "avaliação" : "avaliações"}</span>}</div></div>
    </div>
    <main>
      {p.servicos.length > 0 && <section id="servicos" className="pv-servicos"><h2>O que você encontra aqui</h2><ul>{p.servicos.map((s, i) => <li key={i}><a href={href} {...fora}><span>{s}</span><small>{c.tipo === "fone" ? "Ligar" : "Perguntar"}</small></a></li>)}</ul></section>}
      {p.sobre && <section id="sobre" className="pv-sobre"><h2>Quem somos</h2><p>{p.sobre}</p></section>}
      {p.opinioes.length > 0 && <section className="pv-opinioes"><h2>O que dizem no Google</h2><div>{p.opinioes.map((o, i) => <blockquote key={i}><p>{o}</p><footer>Avaliação de 5 estrelas</footer></blockquote>)}</div></section>}
      <section id="contato" className="pv-contato"><h2>{p.endereco ? "Venha ou chame" : "Fale com a gente"}</h2>
        <dl>{p.endereco && <div><dt>Endereço</dt><dd>{p.endereco}{p.url && <a href={p.url} target="_blank" rel="noreferrer">Como chegar</a>}</dd></div>}
          <div><dt>{c.tipo === "zap" ? "WhatsApp" : "Telefone"}</dt><dd>{p.tel || "O número da empresa entra aqui"}</dd></div></dl>
        {c.href && <Botao />}</section>
    </main>
    <footer className="pv-pe"><span>{p.nome}</span>{p.cidade && <span>{p.cidade}</span>}</footer>
    {c.href && <div className="pv-fixo"><Botao /></div>}
  </div>;
}
