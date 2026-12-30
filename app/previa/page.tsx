"use client";
import { useEffect, useState } from "react";
import { linkZap } from "@/lib/leads";
import { abrirPacote, codificar } from "@/lib/link";
import { ALBUM, completa, CORES, ESTILOS, FOTOS, LIMITES, PARTES, PECAS, previaValida, recadoPrevia, outroLayout, type Cor, type Estilo, type Foto, type Previa } from "@/lib/previa";
import { SitePrevia } from "@/componentes/previa-site";
import "@/componentes/previa.css";
import "@/componentes/previa-livre.css";

const NOMES = { tema: "Letra e fundo", abre: "Abertura", servicos: "Serviços", sobre: "Sobre", opinioes: "Avaliações", fim: "Contato" } as const;
const CAMPOS = { titulo: "Título", texto: "Frase de apoio", frase: "Frase grande no meio da página" } as const;
export default function Pagina() {
  const [p, setP] = useState<Previa | null>(null), [erro, setErro] = useState(false), [dono, setDono] = useState(false), [ajuste, setAjuste] = useState(false), [aviso, setAviso] = useState("");
  const [servicos, setServicos] = useState(""), [vez, setVez] = useState(0);
  useEffect(() => {
    const ler = () => {
      setErro(false); setDono(new URLSearchParams(location.search).has("ajustar"));
      abrirPacote(location.hash.slice(1)).then((x) => { if (!previaValida(x)) throw new Error("link inválido"); setP(completa(x)); setServicos(x.servicos.join("\n")); document.title = `Prévia do site ${x.nome}`; }).catch(() => { setP(null); setErro(true); });
    };
    ler(); addEventListener("hashchange", ler); return () => removeEventListener("hashchange", ler);
  }, []);
  if (erro) return <main className="pv-erro"><p>Este link está incompleto. Peça para quem enviou mandar de novo.</p></main>;
  if (!p) return null;
  /** Troca na tela e no endereço, para o ajuste não se perder ao recarregar. */
  const mudar = (x: Partial<Previa>) => { const n = { ...p, ...x }; setP(n); setAviso(""); codificar(n).then((h) => history.replaceState(null, "", `${location.pathname}${location.search}#${h}`)); };
  /** Cada toque monta outro site com as mesmas informações. */
  const outro = () => { const n = vez + 1; setVez(n); mudar(outroLayout(p, n)); scrollTo({ top: 0 }); };
  const link = async () => `${location.origin}/previa#${await codificar(p)}`;
  async function copiar() {
    try { await navigator.clipboard.writeText(await link()); setAviso("Link copiado. É só colar na conversa."); } catch { setAviso("O navegador não deixou copiar. Use Enviar pelo WhatsApp."); }
  }
  async function enviar() {
    const j = window.open("", "_blank"), u = linkZap(p!.tel, recadoPrevia(p!.nome, p!.quem, await link()));
    if (j) { j.opener = null; j.location.href = u; } else location.href = u;
  }
  return <>
    {dono && <section className="pv-dono" aria-label="Seus controles">
      <div className="pv-acoes"><p>Só você vê esta barra. <span aria-live="polite">{aviso}</span></p>
        <button type="button" className="btn ghost" onClick={outro}>Outro layout</button><button type="button" className="btn ghost" aria-expanded={ajuste} onClick={() => setAjuste(!ajuste)}>{ajuste ? "Fechar ajustes" : "Ajustar"}</button><button type="button" className="btn ghost" onClick={copiar}>Copiar link</button><button type="button" onClick={enviar}>Enviar pelo WhatsApp</button></div>
      {ajuste && <div className="pv-ajustes">
        <fieldset><legend>Estilo</legend><div className="pv-estilos">{(Object.keys(ESTILOS) as Estilo[]).map((e) => <button key={e} type="button" className="btn ghost" aria-pressed={p.estilo === e} onClick={() => mudar({ estilo: e })}>{ESTILOS[e]}</button>)}</div></fieldset>
        {p.estilo === "livre" && PARTES.map((k, i) => <div key={k}><label htmlFor={`peca-${k}`}>{NOMES[k]}</label><select id={`peca-${k}`} value={p.pecas![i]} onChange={(e) => mudar({ pecas: p.pecas!.map((x, j) => (j === i ? e.target.value : x)) })}>{Object.entries(PECAS[k]).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>)}
        <fieldset><legend>Cor</legend>{(Object.keys(CORES) as Cor[]).map((c) => <button key={c} type="button" className="pv-cor" style={{ background: CORES[c] }} aria-label={c} aria-pressed={p.cor === c} onClick={() => mudar({ cor: c })} />)}</fieldset>
        {(Object.keys(CAMPOS) as (keyof typeof CAMPOS)[]).map((c) => <div key={c}><label htmlFor={c}>{CAMPOS[c]}</label><textarea id={c} rows={2} value={p[c] ?? ""} maxLength={LIMITES[c]} onChange={(e) => mudar({ [c]: e.target.value })} /></div>)}
        <div><label htmlFor="servicos">Serviços, um por linha</label><textarea id="servicos" rows={5} value={servicos} onChange={(e) => { setServicos(e.target.value); mudar({ servicos: e.target.value.split("\n").map((s) => s.trim().slice(0, LIMITES.servico)).filter(Boolean).slice(0, LIMITES.servicos) }); }} /></div>
        <div><label htmlFor="sobre">Sobre a empresa</label><textarea id="sobre" rows={5} value={p.sobre} maxLength={LIMITES.sobre} placeholder="Vazio: esta parte não aparece" onChange={(e) => mudar({ sobre: e.target.value })} /></div>
        <div><label htmlFor="foto">Fotos do ramo</label><select id="foto" value={p.foto} onChange={(e) => mudar({ foto: e.target.value as Foto, capa: 0 })}>{(Object.keys(FOTOS) as Foto[]).map((f) => <option key={f} value={f}>{FOTOS[f]}</option>)}</select></div>
        <fieldset><legend>Foto de abertura</legend><div className="pv-capas">{ALBUM[p.foto].map((f, i) => <button key={f} type="button" aria-label={`Foto ${i + 1}`} aria-pressed={p.capa === i} onClick={() => mudar({ capa: i })}><img src={`/previa/${f}.webp`} alt="" /></button>)}</div></fieldset>
      </div>}
    </section>}
    <SitePrevia p={p} />
  </>;
}
