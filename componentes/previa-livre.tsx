import type { CSSProperties, ReactNode } from "react";
import { palavras, src, Botao, Dados, Foto, Frase, Nav, Nota, Opinioes, Pe, Seta, Titulo, type D } from "./previa-pecas";

type P = { d: D };
type Site = Record<string, (x: P) => ReactNode>;
const fotoDe = (d: D, i: number) => src(d.fotos[(i + 1) % d.fotos.length]);
const Chamada = ({ d }: P) => <div className="chama sobe"><p>{d.p.texto}</p><Botao d={d} /></div>;
const Serv = ({ d, tipo, titulo = "O que fazemos", children }: P & { tipo: string; titulo?: string; children: ReactNode }) => d.p.servicos.length ? <section id="servicos" className={`s-${tipo}`} {...(tipo === "abas" ? { "data-troca": true } : {})}><h2 data-r>{titulo}</h2>{children}</section> : null;
const Ligar = ({ d, children }: P & { children: ReactNode }) => <a href={d.href} {...d.fora}>{children}</a>;

const ABRE: Site = {
  // a foto entra no meio da frase, como se fosse uma palavra
  frase: ({ d }) => <><h1>{palavras(d.ini).map((w, i) => <span key={i}>{w} </span>)}<img className="palavra" src={src(d.fotos[0])} alt="" /> <em>{d.fim}</em></h1><div className="pe-abre"><Chamada d={d} /><Nota d={d} /></div><Foto f={d.fotos[1]} capa className="tira-foto" /></>,
  metade: ({ d }) => <><div className="texto"><Titulo d={d} /><Chamada d={d} /><Nota d={d} /></div><Foto f={d.fotos[0]} capa /></>,
  janela: ({ d }) => <><div className="texto"><Titulo d={d} /><Chamada d={d} /></div><Foto f={d.fotos[0]} capa /></>,
  cartao: ({ d }) => <><Foto f={d.fotos[0]} capa /><div className="texto"><Titulo d={d} /><Chamada d={d} /></div></>,
  colunas: ({ d }) => <><div className="texto"><Titulo d={d} /><Chamada d={d} /></div><div className="cols">{d.fotos.map((f) => <Foto key={f} f={f} capa />)}</div></>,
  letreiro: ({ d }) => <><p className="enorme" aria-hidden="true" style={{ "--n": Math.max(7, d.p.nome.length) } as CSSProperties}>{d.p.nome}</p><Foto f={d.fotos[0]} capa /><div className="texto"><Titulo d={d} /><Chamada d={d} /></div></>,
  capa: ({ d }) => <><Foto f={d.fotos[0]} capa /><Titulo d={d} /><div className="col"><Nota d={d} /><Chamada d={d} /></div><Foto f={d.fotos[1]} capa className="menor" /></>,
  leque: ({ d }) => <><div className="texto"><Titulo d={d} /><Chamada d={d} /></div><div className="cartas">{[1, 0, 2].map((i) => <Foto key={i} f={d.fotos[i]} capa />)}</div></>,
};
const SERVICOS: Site = {
  tabela: ({ d }) => <Serv d={d} tipo="tabela"><ul>{d.p.servicos.map((s, i) => <li key={i} data-r><Ligar d={d}><h3>{s}</h3><span>{d.fone ? "Ligar" : "Perguntar"}</span><Seta /></Ligar></li>)}</ul></Serv>,
  cartoes: ({ d }) => <Serv d={d} tipo="cartoes"><ul>{d.p.servicos.map((s, i) => <li key={i} data-r><Ligar d={d}><div className="corte"><img src={fotoDe(d, i)} alt="" loading="lazy" /></div><h3>{s}</h3></Ligar></li>)}</ul></Serv>,
  trilho: ({ d }) => <Serv d={d} tipo="trilho"><ul tabIndex={0} aria-label="Serviços, deslize para o lado">{d.p.servicos.map((s, i) => <li key={i}><Ligar d={d}><img src={fotoDe(d, i)} alt="" loading="lazy" /><h3>{s}</h3></Ligar></li>)}</ul></Serv>,
  abas: ({ d }) => <Serv d={d} tipo="abas"><ul>{d.p.servicos.map((s, i) => <li key={i} data-i><Ligar d={d}><h3>{s}</h3></Ligar></li>)}</ul><div className="vitrine" aria-hidden="true">{d.fotos.map((f) => <img key={f} data-foto src={src(f)} alt="" loading="lazy" />)}</div></Serv>,
  texto: ({ d }) => <Serv d={d} tipo="texto" titulo="Conte com a gente para"><p data-r>{d.p.servicos.map((s, i) => <span key={i}><Ligar d={d}>{s}</Ligar>{i < d.p.servicos.length - 1 ? <i> / </i> : ""}</span>)}</p></Serv>,
  grade: ({ d }) => <Serv d={d} tipo="grade"><ul>{d.p.servicos.map((s, i) => <li key={i} data-r><Ligar d={d}><h3>{s}</h3><Seta /></Ligar></li>)}</ul></Serv>,
  painel: ({ d }) => <Serv d={d} tipo="painel"><div className="dupla"><Foto f={d.fotos[1]} /><ul>{d.p.servicos.map((s, i) => <li key={i}><Ligar d={d}><h3>{s}</h3><Seta /></Ligar></li>)}</ul></div></Serv>,
};
const SOBRE: Site = {
  lado: ({ d }) => d.p.sobre ? <section id="sobre" className="q-lado"><div data-r><h2>Quem somos</h2><p>{d.p.sobre}</p></div><Foto f={d.fotos[2]} /></section> : null,
  citacao: ({ d }) => d.p.sobre ? <section id="sobre" className="q-citacao"><h2 data-r>Quem somos</h2><p data-r>{d.p.sobre}</p></section> : null,
  numero: ({ d }) => d.nota || d.p.sobre ? <section id="sobre" className="q-numero">{d.nota && <div className="placar" data-r><b>{d.nota}</b><span>{d.quantas}</span></div>}{d.p.sobre && <div data-r><h2>Quem somos</h2><p>{d.p.sobre}</p></div>}</section> : null,
  janela: ({ d }) => d.p.sobre ? <section id="sobre" className="q-janela"><Foto f={d.fotos[2]} /><div data-r><h2>Quem somos</h2><p>{d.p.sobre}</p></div></section> : null,
};
const Opin = (tipo: string) => function Bloco({ d }: P) { return <div className={`o-${tipo}`}><Opinioes d={d} titulo="O que dizem no Google" /></div>; };
const OPINIOES: Site = { colunas: Opin("colunas"), grande: Opin("grande"), cartoes: Opin("cartoes") };
const convite = (d: D) => (d.p.endereco ? "Venha nos conhecer" : "Fale com a gente");
const Contato = ({ d, titulo }: P & { titulo?: boolean }) => <div className="conta" data-r>{titulo && <h2>{convite(d)}</h2>}<Dados d={d} />{d.c.href && <Botao d={d} />}</div>;
const FIM: Site = {
  faixa: ({ d }) => <section id="contato" className="f-faixa"><h2 data-r>{convite(d)}</h2><Contato d={d} /></section>,
  dupla: ({ d }) => <section id="contato" className="f-dupla"><Contato d={d} titulo /><Foto f={d.fotos[3]} /></section>,
  numero: ({ d }) => <section id="contato" className="f-numero"><h2 data-r>{convite(d)}</h2><a className="tel" href={d.href} {...d.fora} data-r>{d.p.tel}</a><Contato d={d} /></section>,
  foto: ({ d }) => <section id="contato" className="f-foto"><Foto f={d.fotos[3]} /><Contato d={d} titulo /></section>,
};
/** Site montado: tema, abertura, serviços, sobre, avaliações e contato escolhidos em separado. As cores e as letras vêm do tema, por isso tudo combina. */
export function Livre({ d }: P) {
  const [, a, s, q, o, f] = d.p.pecas, Abre = ABRE[a], Servicos = SERVICOS[s], Sobre = SOBRE[q], Ops = OPINIOES[o], Fim = FIM[f];
  // a frase muda de lugar conforme a abertura, para a página não ter sempre a mesma ordem
  const antes = a === "metade" || a === "cartao" || a === "leque" || a === "letreiro";
  return <><div className={`topo-${a} abertura`}><Nav d={d} /><div className="cena"><Abre d={d} /></div></div>
    <main>{antes && <Frase d={d} />}<Servicos d={d} />{!antes && <Frase d={d} />}<Sobre d={d} /><Ops d={d} /><Fim d={d} /></main>
    <Pe d={d} grande={a !== "letreiro" && f !== "numero"} /></>;
}
