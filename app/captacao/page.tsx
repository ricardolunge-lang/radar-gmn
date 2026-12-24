"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { num } from "@/lib/analise";
import { abrirPacote } from "@/lib/link";
import { abordagem, chance, ETAPAS, juntarLeads, linkZap, urlMaps, type Etapa, type Lead, type LeadNovo } from "@/lib/leads";
import { Menu } from "@/componentes/menu";
import { Entrada, usarQuadro } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
const COLS = (Object.keys(ETAPAS) as Etapa[]).filter((e) => e !== "nao");
const hoje = () => new Date().toLocaleDateString("sv-SE");
const br = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

export default function Captacao() {
  const { estado, quadro, mudar, msg, salvo, entrar } = usarQuadro();
  const leads = useMemo(() => quadro.leads ?? [], [quadro]);
  const [novos, setNovos] = useState<LeadNovo[] | null>(null);
  const [fora, setFora] = useState<Set<string>>(new Set());
  const [nicho, setNicho] = useState("");
  const [filtro, setFiltro] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);
  const [perdidos, setPerdidos] = useState(false);
  const [apagar, setApagar] = useState(false);
  const [aviso, setAviso] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const m = /^#l=([\w-]+)$/.exec(location.hash); if (!m) return;
    abrirPacote(m[1]).then((x) => {
      const p = x as { nicho?: unknown; lista?: Record<string, unknown>[] }; if (!Array.isArray(p.lista)) throw new Error();
      setNicho(String(p.nicho ?? "").slice(0, 100));
      setNovos(p.lista.slice(0, 100).flatMap((l) => (typeof l?.id === "string" && /^[\w-]{3,300}$/.test(l.id) && typeof l.nome === "string" ? [{ id: l.id, nome: l.nome.slice(0, 200), nicho: "", url: urlMaps(l.url), tel: "", nota: typeof l.nota === "number" ? l.nota : null, avaliacoes: typeof l.avaliacoes === "number" ? l.avaliacoes : 0, site: typeof l.site === "boolean" ? l.site : null }] : [])).sort((a, b) => chance(b).pontos - chance(a).pontos));
    }).catch(() => setAviso("A lista da extensão chegou incompleta. Volte ao Maps e tente de novo."));
  }, []);
  const lead = leads.find((l) => l.id === aberto);
  useEffect(() => { const j = janela.current; if (lead && j && !j.open) j.showModal(); if (!lead && j?.open) j.close(); }, [lead]);
  if (estado !== "pronto") return <main className="wrap analise"><Menu aba="/captacao" />{estado === "senha" ? <Entrada titulo="Captação" entrar={entrar} msg={msg} /> : <p className="aviso">{msg || "Abrindo a captação…"}</p>}</main>;

  const gravar = (l: Lead[]) => mudar({ ...quadro, leads: l });
  const trocar = (id: string, p: Partial<Lead>) => gravar(leads.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const nichos = [...new Set(leads.map((l) => l.nicho).filter(Boolean))].sort(), D = hoje();
  const vis = leads.filter((l) => !filtro || l.nicho === filtro), atrasados = vis.filter((l) => l.prox && l.prox <= D && !["cliente", "nao"].includes(l.etapa)).length;
  // quem tem retorno marcado vem primeiro; depois, quem mais precisa de ajuda
  const ordem = (a: Lead, b: Lead) => (a.prox || "9") .localeCompare(b.prox || "9") || chance(b).pontos - chance(a).pontos;
  const analisar = (l: Lead) => `/?id=${encodeURIComponent(l.id)}`;
  const jaTem = new Set(leads.map((l) => l.id)), marcados = novos?.filter((n) => !fora.has(n.id)) ?? [];
  const cols: Etapa[] = perdidos ? [...COLS, "nao"] : COLS;
  return <main className="wrap quadro"><Menu aba="/captacao" />
    {(msg || aviso) && <p className="aviso erro" role="alert">{msg || aviso}</p>}
    {novos && <section className="importar"><h2>{novos.length} empresas vindas do Maps</h2>
      <div><label htmlFor="ni">Nicho</label><input id="ni" value={nicho} maxLength={100} onChange={(e) => setNicho(e.target.value)} placeholder="ex: clínica de estética Barra Velha" /></div>
      <ul>{novos.map((n) => <li key={n.id}><label><input type="checkbox" checked={!fora.has(n.id)} onChange={() => setFora((s) => { const x = new Set(s); if (!x.delete(n.id)) x.add(n.id); return x; })} /><span>{n.nome}<small>{[`${n.nota === null ? "sem nota" : `nota ${num(n.nota)}`}, ${n.avaliacoes} avaliações`, ...chance(n).motivos.filter((m) => m === "sem site"), jaTem.has(n.id) ? "já está no funil" : ""].filter(Boolean).join(", ")}</small></span></label></li>)}</ul>
      <div className="acoes"><button type="button" disabled={!marcados.length} onClick={() => { gravar(juntarLeads(leads, marcados.map((n) => ({ ...n, nicho: nicho.trim() })), D)); setNovos(null); history.replaceState(null, "", "/captacao"); }}>Guardar {marcados.length}</button><button type="button" className="btn ghost" onClick={() => { setNovos(null); history.replaceState(null, "", "/captacao"); }}>Descartar</button></div></section>}
    {!leads.length ? !novos && <div className="vazio"><h1>Seu funil está vazio</h1><p>Pesquise um nicho no Google Maps, como "dentista em Barra Velha", clique no ícone da extensão e em Guardar em Captação. As empresas chegam aqui, com as que mais precisam de ajuda em cima.</p><a className="btn" href="/extensao">Instalar a extensão</a></div> : <>
      <div className="filtros"><div><label htmlFor="f">Nicho</label><select id="f" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="">Todos</option>{nichos.map((n) => <option key={n}>{n}</option>)}</select></div>
        <button type="button" className="btn ghost" aria-pressed={perdidos} onClick={() => setPerdidos(!perdidos)}>{perdidos ? "Esconder" : "Mostrar"} quem não quis</button><span className="salvo" aria-live="polite">{salvo === "salvando" ? "Salvando…" : salvo === "salvo" ? "Salvo" : ""}</span></div>
      <div className="placar">{atrasados > 0 && <div><b className="hoje">{atrasados}</b><span>para retornar hoje</span></div>}{cols.map((k) => <div key={k}><b>{vis.filter((l) => l.etapa === k).length}</b><span>{ETAPAS[k].toLowerCase()}</span></div>)}</div>
      <div className="colunas funil" style={perdidos ? { gridTemplateColumns: "repeat(6, minmax(230px, 1fr))" } : undefined}>{cols.map((k) => { const l = vis.filter((x) => x.etapa === k).sort(ordem); return <section key={k} className="coluna" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (leads.some((x) => x.id === id)) trocar(id, { etapa: k }); }}><h2>{ETAPAS[k]} <span>{l.length}</span></h2>
        {l.map((x) => <button type="button" key={x.id} className="cartao" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)} onClick={() => { setApagar(false); setAberto(x.id); }}><b>{x.nome}</b><small>{x.nota === null ? "Sem nota" : `Nota ${num(x.nota)}`}, {x.avaliacoes} avaliações{x.site === false && ", sem site"}</small>{x.prox && <small className={x.prox <= D ? "hoje" : ""}>Retornar em {br(x.prox)}</small>}{x.obs && <small className="anot">{x.obs}</small>}</button>)}</section>; })}</div></>}
    <dialog ref={janela} onClose={() => setAberto(null)} onClick={(e) => { if (e.target === janela.current) setAberto(null); }} aria-labelledby="tl">{lead && <div className="dentro"><small>{lead.nicho || "Sem nicho"}</small><h2 id="tl">{lead.nome}</h2>
      <div className="mover" role="group" aria-label="Etapa">{(Object.keys(ETAPAS) as Etapa[]).map((k) => <button type="button" key={k} aria-pressed={lead.etapa === k} onClick={() => trocar(lead.id, { etapa: k })}>{ETAPAS[k]}</button>)}</div>
      {chance(lead).motivos.length > 0 && <p className="dica" style={{ marginTop: 16 }}>Por onde puxar conversa: {chance(lead).motivos.join(", ")}.</p>}
      <div className="acoes"><a className="btn" href={linkZap(lead.tel, abordagem(lead.nome))} target="_blank" rel="noreferrer">Abordar no WhatsApp</a><a className="btn ghost" href={analisar(lead)}>Analisar</a><a className="btn ghost" href={`/proposta?id=${encodeURIComponent(lead.id)}`} target="_blank">Proposta</a>{lead.url && <a className="btn ghost" href={lead.url} target="_blank" rel="noreferrer">Ver no Maps</a>}</div>
      <label htmlFor="te">WhatsApp ou telefone</label><input id="te" type="tel" value={lead.tel} maxLength={40} onChange={(e) => trocar(lead.id, { tel: e.target.value })} placeholder="Copie do perfil no Maps" />
      <label htmlFor="pr">Retornar em</label><input id="pr" type="date" value={lead.prox} onChange={(e) => trocar(lead.id, { prox: e.target.value })} />
      <label htmlFor="ob">Anotações</label><textarea id="ob" value={lead.obs} maxLength={4000} onChange={(e) => trocar(lead.id, { obs: e.target.value })} />
      <div className="fecha"><button type="button" className="btn ghost" onClick={() => { if (!apagar) return setApagar(true); gravar(leads.filter((l) => l.id !== lead.id)); setAberto(null); }}>{apagar ? "Confirmar: apagar" : "Apagar"}</button><button type="button" onClick={() => setAberto(null)}>Fechar</button></div></div>}</dialog>
  </main>;
}
