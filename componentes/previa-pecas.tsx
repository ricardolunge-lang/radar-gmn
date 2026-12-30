"use client";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { num } from "@/lib/analise";
import { ALBUM, completa, contatoDe, CORES, partirTitulo, type Previa } from "@/lib/previa";

export const src = (f: string) => `/previa/${f}.webp`;
/** Tudo o que os sites usam, já resolvido. */
export function preparar(bruta: Previa) {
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
export type D = ReturnType<typeof preparar>;
export const Seta = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10" /></svg>;
export const Botao = ({ d, className = "" }: { d: D; className?: string }) => <a className={`b ${className}`} data-ima href={d.href} {...d.fora}><span>{d.acao}</span><i><Seta /></i></a>;
export const Foto = ({ f, className = "", capa }: { f: string; className?: string; capa?: boolean }) => <div className={`foto ${className}`} data-p {...(capa ? {} : { "data-r": "foto" })}><img src={src(f)} alt="" {...(capa ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} /></div>;
export const palavras = (s: string) => s.split(/\s+/).filter(Boolean);
/** Cada palavra sobe de dentro da própria linha. */
export const Titulo = ({ d }: { d: D }) => { const a = palavras(d.ini), mask = (w: string, i: number) => <Fragment key={i}><span className="w"><span style={{ animationDelay: `${0.15 + i * 0.07}s` }}>{w}</span></span>{" "}</Fragment>;
  return <h1>{a.map(mask)}<em>{palavras(d.fim).map((w, i) => mask(w, i + a.length))}</em></h1>; };
export const Frase = ({ d }: { d: D }) => d.p.frase ? <section className="frase"><p data-f>{palavras(d.p.frase).map((w, i) => <span key={i}>{w} </span>)}</p></section> : null;
export const Nav = ({ d, children }: { d: D; children?: ReactNode }) => <header className="nav"><a className="nome" href="#topo">{d.p.nome}</a><nav aria-label="Partes do site"><a href="#servicos">Serviços</a>{d.p.sobre && <a href="#sobre">Sobre</a>}<a href="#contato">Contato</a></nav>{children ?? <Botao d={d} className="mini" />}</header>;
export const Passos = ({ d, titulo }: { d: D; titulo: string }) => <section className="passos"><h2 data-r>{titulo}</h2><ol>{d.passos.map(([a, b], i) => <li key={a} data-r style={{ transitionDelay: `${i * 0.09}s` }}><b>{i + 1}</b><h3>{a}</h3><p>{b}</p></li>)}</ol></section>;
export const Opinioes = ({ d, titulo }: { d: D; titulo: string }) => d.p.opinioes.length ? <section className="ops"><h2 data-r>{titulo}</h2><div>{d.p.opinioes.map((o, i) => <blockquote key={i} data-r style={{ transitionDelay: `${i * 0.09}s` }}><p>{o}</p><footer>Avaliação de 5 estrelas no Google</footer></blockquote>)}</div></section> : null;
export const Dados = ({ d }: { d: D }) => <dl className="dados">{d.p.endereco && <div><dt>Endereço</dt><dd>{d.p.endereco}{d.p.url && <a href={d.p.url} target="_blank" rel="noreferrer">Como chegar</a>}</dd></div>}<div><dt>{d.c.tipo === "zap" ? "WhatsApp" : "Telefone"}</dt><dd>{d.p.tel || "O número da empresa entra aqui"}</dd></div></dl>;
export const Pe = ({ d, grande }: { d: D; grande?: boolean }) => <footer className="pe">{grande && <p className="gigante" aria-hidden="true" style={{ "--n": Math.max(9, d.p.nome.length) } as CSSProperties}>{d.p.nome}</p>}<div><span>{d.p.nome}</span>{d.p.cidade && <span>{d.p.cidade}</span>}</div></footer>;
export const Nota = ({ d }: { d: D }) => d.nota ? <p className="nota"><b>{d.nota}</b><span>{d.quantas}</span></p> : null;
