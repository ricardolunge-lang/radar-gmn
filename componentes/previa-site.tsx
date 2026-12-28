"use client";
import { Fragment, useRef, type CSSProperties, type ReactNode } from "react";
import { num } from "@/lib/analise";
import { ALBUM, completa, contatoDe, CORES, partirTitulo, type Estilo, type Previa } from "@/lib/previa";
import { useMovimento } from "./movimento";

const src = (f: string) => `/previa/${f}.webp`;
/** Tudo o que os seis sites usam, já resolvido. */
function preparar(bruta: Previa) {
  const p = completa(bruta), c = contatoDe(p.tel), fotos = ALBUM[p.foto], fone = c.tipo === "fone";
  const [ini, fim] = partirTitulo(p.titulo, p.cidade), maior = Math.max(1, ...p.titulo.split(/\s+/).map((x) => x.length));
  return {
    p, c, ini, fim, fone, href: c.href || "#contato", fora: c.tipo === "zap" ? { target: "_blank", rel: "noreferrer" } : {},
    acao: fone ? "Ligar agora" : "Chamar no WhatsApp", fotos: [...fotos.slice(p.capa), ...fotos.slice(0, p.capa)],
    nota: p.nota !== null && p.nota >= 4 && p.avaliacoes > 0 ? num(p.nota) : "", quantas: `${p.avaliacoes} ${p.avaliacoes === 1 ? "avaliação" : "avaliações"} no Google`,
    // título comprido, ou com palavra comprida, sai menor para caber
    t: Math.min(1, Math.sqrt(34 / Math.max(34, p.titulo.length)), 10 / Math.max(10, maior)),
    passos: [["Chame", fone ? "Ligue e conte o que você precisa." : "Mande uma mensagem e conte o que você precisa."], ["Combine", "Tire suas dúvidas, veja as opções e escolha o melhor dia."], ["Pronto", p.endereco ? "Venha até nós. O resto fica por nossa conta." : "O resto fica por nossa conta."]] as const,
  };
}
type D = ReturnType<typeof preparar>;
const Seta = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10" /></svg>;
const Botao = ({ d, className = "" }: { d: D; className?: string }) => <a className={`b ${className}`} data-ima href={d.href} {...d.fora}><span>{d.acao}</span><i><Seta /></i></a>;
const Foto = ({ f, className = "", capa }: { f: string; className?: string; capa?: boolean }) => <div className={`foto ${className}`} data-p {...(capa ? {} : { "data-r": "foto" })}><img src={src(f)} alt="" {...(capa ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} /></div>;
const palavras = (s: string) => s.split(/\s+/).filter(Boolean);
/** Cada palavra sobe de dentro da própria linha. */
const Titulo = ({ d }: { d: D }) => { const a = palavras(d.ini), mask = (w: string, i: number) => <Fragment key={i}><span className="w"><span style={{ animationDelay: `${0.15 + i * 0.07}s` }}>{w}</span></span>{" "}</Fragment>;
  return <h1>{a.map(mask)}<em>{palavras(d.fim).map((w, i) => mask(w, i + a.length))}</em></h1>; };
const Frase = ({ d }: { d: D }) => d.p.frase ? <section className="frase"><p data-f>{palavras(d.p.frase).map((w, i) => <span key={i}>{w} </span>)}</p></section> : null;
const Nav = ({ d, children }: { d: D; children?: ReactNode }) => <header className="nav"><a className="nome" href="#topo">{d.p.nome}</a><nav aria-label="Partes do site"><a href="#servicos">Serviços</a>{d.p.sobre && <a href="#sobre">Sobre</a>}<a href="#contato">Contato</a></nav>{children ?? <Botao d={d} className="mini" />}</header>;
const Passos = ({ d, titulo }: { d: D; titulo: string }) => <section className="passos"><h2 data-r>{titulo}</h2><ol>{d.passos.map(([a, b], i) => <li key={a} data-r style={{ transitionDelay: `${i * 0.09}s` }}><b>{i + 1}</b><h3>{a}</h3><p>{b}</p></li>)}</ol></section>;
const Opinioes = ({ d, titulo }: { d: D; titulo: string }) => d.p.opinioes.length ? <section className="ops"><h2 data-r>{titulo}</h2><div>{d.p.opinioes.map((o, i) => <blockquote key={i} data-r style={{ transitionDelay: `${i * 0.09}s` }}><p>{o}</p><footer>Avaliação de 5 estrelas no Google</footer></blockquote>)}</div></section> : null;
const Dados = ({ d }: { d: D }) => <dl className="dados">{d.p.endereco && <div><dt>Endereço</dt><dd>{d.p.endereco}{d.p.url && <a href={d.p.url} target="_blank" rel="noreferrer">Como chegar</a>}</dd></div>}<div><dt>{d.c.tipo === "zap" ? "WhatsApp" : "Telefone"}</dt><dd>{d.p.tel || "O número da empresa entra aqui"}</dd></div></dl>;
const Pe = ({ d, grande }: { d: D; grande?: boolean }) => <footer className="pe">{grande && <p className="gigante" aria-hidden="true" style={{ "--n": Math.max(9, d.p.nome.length) } as CSSProperties}>{d.p.nome}</p>}<div><span>{d.p.nome}</span>{d.p.cidade && <span>{d.p.cidade}</span>}</div></footer>;
const Nota = ({ d }: { d: D }) => d.nota ? <p className="nota"><b>{d.nota}</b><span>{d.quantas}</span></p> : null;

/** Foto dentro de uma moldura clara, título leve com itálico e cartões que se empilham. */
const Moldura = ({ d }: { d: D }) => <>
  <div className="abre"><Foto f={d.fotos[0]} capa /><Nav d={d} />
    <div className="chama"><Titulo d={d} /><p className="sobe">{d.p.texto}</p><div className="sobe"><Botao d={d} /></div></div>
    <div className="tira sobe"><div>{d.fotos.slice(1).map((f) => <img key={f} src={src(f)} alt="" />)}</div><Nota d={d} /></div></div>
  <main><Frase d={d} />
    {d.p.servicos.length > 0 && <section id="servicos" className="pilha"><h2 data-r>O que fazemos <em>por você</em></h2>{d.p.servicos.map((s, i) => <article key={i} style={{ "--i": i } as CSSProperties}><img src={src(d.fotos[(i + 1) % d.fotos.length])} alt="" loading="lazy" /><div><h3>{s}</h3><a className="fio" href={d.href} {...d.fora}>{d.fone ? "Ligar e perguntar" : "Perguntar no WhatsApp"}</a></div></article>)}</section>}
    {d.p.sobre && <section id="sobre" className="sobre"><Foto f={d.fotos[2]} /><div data-r><h2>Quem <em>cuida de você</em></h2><p>{d.p.sobre}</p></div></section>}
    <Passos d={d} titulo="Simples do começo ao fim" /><Opinioes d={d} titulo="O que dizem no Google" />
    <section id="contato" className="fecha"><Foto f={d.fotos[1]} /><div data-r><h2>Vamos <em>conversar?</em></h2><Dados d={d} />{d.c.href && <Botao d={d} />}</div></section>
  </main><Pe d={d} /></>;

/** Tela inteira escura, serifa grande e lista de serviços com foto que segue o mouse. */
const Noturno = ({ d }: { d: D }) => <>
  <div className="abre"><Foto f={d.fotos[0]} capa /><Nav d={d}><a className="fio" href={d.href} {...d.fora}>{d.fone ? "Ligar" : "WhatsApp"}</a></Nav>
    <div className="chama"><Titulo d={d} /><div className="sobe"><p>{d.p.texto}</p><Botao d={d} /></div></div></div>
  <main><Frase d={d} />
    {d.p.servicos.length > 0 && <section id="servicos" className="lista" data-troca data-segue><h2 data-r>Serviços</h2><ul>{d.p.servicos.map((s, i) => <li key={i} data-i data-r><a href={d.href} {...d.fora}><span>{s}</span><Seta /></a></li>)}</ul><div className="quadro" data-quadro aria-hidden="true">{d.fotos.map((f) => <img key={f} data-foto src={src(f)} alt="" loading="lazy" />)}</div></section>}
    <div className="dupla"><Foto f={d.fotos[1]} /><Foto f={d.fotos[2]} /></div>
    {(d.p.sobre || d.nota) && <section id="sobre" className="sobre">{d.nota && <div className="placar" data-r><b>{d.nota}</b><span>{d.quantas}</span></div>}{d.p.sobre && <div data-r><h2>A casa</h2><p>{d.p.sobre}</p></div>}</section>}
    <Opinioes d={d} titulo="Quem já veio" />
    <section id="contato" className="fecha"><Foto f={d.fotos[3]} /><div data-r><h2>{d.p.endereco ? "Venha nos conhecer" : "Fale com a gente"}</h2><Dados d={d} />{d.c.href && <Botao d={d} />}</div></section>
  </main><Pe d={d} grande /></>;

/** Letra enorme sobre a foto, faixa correndo e serviços que passam de lado. */
const Impacto = ({ d }: { d: D }) => <>
  <div className="abre"><Nav d={d} /><Titulo d={d} /><Foto f={d.fotos[0]} capa /><div className="base sobe"><p>{d.p.texto}</p><Nota d={d} /><Botao d={d} /></div></div>
  <div className="corre" aria-hidden="true"><div>{[0, 1].map((k) => <p key={k}>{[...d.p.servicos, ...d.p.servicos].map((s, i) => <span key={i}>{s}</span>)}</p>)}</div></div>
  <main>
    {d.p.servicos.length > 0 && <section id="servicos" className="lado" data-h><div className="preso"><h2>O que a gente faz</h2><ul data-trilho>{d.p.servicos.map((s, i) => <li key={i}><a href={d.href} {...d.fora}><img src={src(d.fotos[(i + 1) % d.fotos.length])} alt="" loading="lazy" /><h3>{s}</h3><i><Seta /></i></a></li>)}</ul></div></section>}
    <Frase d={d} /><Passos d={d} titulo="Como funciona" />
    {d.p.sobre && <section id="sobre" className="sobre"><Foto f={d.fotos[2]} /><div data-r><h2>Quem somos</h2><p>{d.p.sobre}</p></div></section>}
    <Opinioes d={d} titulo="Quem conhece fala" />
    <section id="contato" className="fecha"><h2 data-r>{d.p.endereco ? "Vem pra cá" : "Fala com a gente"}</h2><Dados d={d} />{d.c.href && <Botao d={d} />}</section>
  </main><Pe d={d} grande /></>;

/** Página branca de galeria: muito espaço, fotos fora de linha e índice que troca a foto. */
const Galeria = ({ d }: { d: D }) => <>
  <div className="abre"><Nav d={d}><a className="fio" href={d.href} {...d.fora}>{d.fone ? "Ligar" : "WhatsApp"}</a></Nav>
    <div className="chama"><Titulo d={d} /><div className="lat sobe"><p>{d.p.texto}</p><Botao d={d} /></div></div>
    <div className="mesa"><Foto f={d.fotos[0]} capa className="um" /><Foto f={d.fotos[1]} capa className="dois" /></div></div>
  <main><Frase d={d} />
    {d.p.servicos.length > 0 && <section id="servicos" className="indice" data-troca><div className="vitrine" aria-hidden="true">{d.fotos.map((f) => <img key={f} data-foto src={src(f)} alt="" loading="lazy" />)}</div><div><h2 data-r>Serviços</h2><ul>{d.p.servicos.map((s, i) => <li key={i} data-i><a href={d.href} {...d.fora}><span>{s}</span><Seta /></a></li>)}</ul></div></section>}
    <div className="parede"><Foto f={d.fotos[2]} className="tres" /><Foto f={d.fotos[3]} className="quatro" /><div className="placa" data-r><Nota d={d} /></div></div>
    {d.p.sobre && <section id="sobre" className="sobre"><h2 data-r>Sobre</h2><p data-r>{d.p.sobre}</p></section>}
    <Passos d={d} titulo="Do primeiro contato à entrega" /><Opinioes d={d} titulo="No Google" />
    <section id="contato" className="fecha"><h2 data-r>Contato</h2><div data-r>{d.c.href ? <a className="numero" href={d.href} {...d.fora}>{d.p.tel}</a> : null}<Dados d={d} /></div></section>
  </main><Pe d={d} /></>;

/** Blocos arredondados que se encaixam, com a foto, a nota e o endereço já na abertura. */
const Mosaico = ({ d }: { d: D }) => <>
  <Nav d={d} />
  <div className="abre"><div className="bl texto"><Titulo d={d} /><div className="sobe"><p>{d.p.texto}</p><Botao d={d} /></div></div><div className="bl alta"><Foto f={d.fotos[0]} capa /></div>
    <div className="bl cheio sobe">{d.nota ? <><b>{d.nota}</b><span>{d.quantas}</span></> : <><b className="pq">{d.p.cidade || "Atendimento"}</b><span>{d.p.cidade ? "e região" : "do começo ao fim"}</span></>}</div><div className="bl baixa sobe"><Foto f={d.fotos[1]} capa /></div></div>
  <main>
    {d.p.servicos.length > 0 && <section id="servicos" className="blocos"><h2 data-r>Tudo o que você precisa, em um lugar</h2><ul>{d.p.servicos.map((s, i) => <li key={i} data-r className={i % 3 === 1 ? "com" : ""}><a href={d.href} {...d.fora}>{i % 3 === 1 && <img src={src(d.fotos[(i + 1) % d.fotos.length])} alt="" loading="lazy" />}<h3>{s}</h3><i><Seta /></i></a></li>)}</ul></section>}
    <Frase d={d} /><Passos d={d} titulo="Três passos e pronto" />
    {d.p.sobre && <section id="sobre" className="sobre"><div className="bl"><Foto f={d.fotos[2]} /></div><div className="bl txt" data-r><h2>Quem somos</h2><p>{d.p.sobre}</p></div></section>}
    <Opinioes d={d} titulo="O que contam no Google" />
    <section id="contato" className="fecha"><div className="bl txt" data-r><h2>{d.p.endereco ? "Venha ou chame" : "Fale com a gente"}</h2><Dados d={d} />{d.c.href && <Botao d={d} />}</div><div className="bl"><Foto f={d.fotos[3]} /></div></section>
  </main><Pe d={d} /></>;

/** Bloco de cor, serifa macia, fotos em arco e os serviços como um cardápio. */
const Atelie = ({ d }: { d: D }) => <>
  <div className="abre"><Nav d={d} /><div className="chama"><Titulo d={d} /><p className="sobe">{d.p.texto}</p><div className="sobe"><Botao d={d} /></div></div><Foto f={d.fotos[0]} capa className="arco" /><Foto f={d.fotos[1]} capa className="bola" /></div>
  <main><Frase d={d} />
    {d.p.servicos.length > 0 && <section id="servicos" className="carta"><div data-r><h2>Para <em>escolher</em></h2><ul>{d.p.servicos.map((s, i) => <li key={i}><a href={d.href} {...d.fora}><span>{s}</span><u /><small>{d.fone ? "ligar" : "perguntar"}</small></a></li>)}</ul></div></section>}
    <div className="arcos">{d.fotos.slice(1).map((f) => <Foto key={f} f={f} />)}</div>
    {d.p.sobre && <section id="sobre" className="sobre"><h2 data-r>Nossa <em>história</em></h2><p data-r>{d.p.sobre}</p></section>}
    <Opinioes d={d} titulo="Quem já provou, conta" /><Passos d={d} titulo="É fácil chegar até nós" />
    <section id="contato" className="fecha"><div data-r><h2>Esperamos <em>você</em></h2>{d.nota && <p className="selo">{d.nota} de 5, com {d.quantas}</p>}<Dados d={d} />{d.c.href && <Botao d={d} />}</div></section>
  </main><Pe d={d} grande /></>;

const SITES: Record<Estilo, (x: { d: D }) => ReactNode> = { moldura: Moldura, noturno: Noturno, impacto: Impacto, galeria: Galeria, mosaico: Mosaico, atelie: Atelie };
export function SitePrevia({ p }: { p: Previa }) {
  const raiz = useRef<HTMLDivElement>(null), d = preparar(p), e = d.p.estilo, Site = SITES[e];
  // o movimento é religado quando muda o que está na tela
  useMovimento(raiz, [e, p.foto, p.capa, p.titulo, p.frase, p.sobre, p.servicos.join("|")].join("·"));
  return <div ref={raiz} id="topo" key={e} className={`pv ${e}`} style={{ "--cor": CORES[p.cor], "--t": d.t } as CSSProperties}>
    <p className="pv-aviso">Prévia de site para {p.nome}, feita pela {p.quem}. Fotos, textos e serviços são exemplos e podem ser trocados.</p>
    <Site d={d} />
    {d.c.href && <div className="pv-fixo"><Botao d={d} /></div>}
  </div>;
}
