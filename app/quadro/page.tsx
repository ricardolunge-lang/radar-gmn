"use client";
import { useEffect, useRef, useState } from "react";
import { AREAS, notaArea, notaGeral, type Area } from "@/lib/analise";
import { itensDoCliente } from "@/lib/link";
import { COLUNAS, type Cartao, type Coluna, type Empresa } from "@/lib/quadro";
import { dataBr } from "@/componentes/antesdepois";
import { LISTA } from "@/componentes/capa";
import { Entrada, usarQuadro } from "@/componentes/usarquadro";
import { modelos } from "@/lib/modelos";
import { Menu } from "@/componentes/menu";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";

const COLS = Object.keys(COLUNAS) as Coluna[];
const area = (a: Cartao["area"]) => (a === "meu" ? "Minha tarefa" : AREAS[a as Area].nome);

export default function Quadro() {
  const { estado, quadro, mudar: gravar, msg, salvo, entrar } = usarQuadro();
  const empresas = quadro.empresas, mudar = (l: Empresa[]) => gravar({ ...quadro, empresas: l });
  const [escolha, setSel] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);
  const [nova, setNova] = useState("");
  const [apagar, setApagar] = useState(false);
  const [copiado, setCopiado] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  useEffect(() => { setSel(new URLSearchParams(location.search).get("id") ?? ""); }, []);
  const sel = empresas.some((e) => e.id === escolha) ? escolha : empresas[0]?.id ?? "";
  const emp = empresas.find((e) => e.id === sel), cartao = emp?.cartoes.find((c) => c.id === aberto);
  const cartoes = (f: (l: Cartao[]) => Cartao[]) => mudar(empresas.map((e) => (e.id === sel ? { ...e, cartoes: f(e.cartoes) } : e)));
  const trocar = (id: string, p: Partial<Cartao>) => cartoes((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const mover = (id: string, coluna: Coluna) => cartoes((l) => { const c = l.find((x) => x.id === id); return c ? [...l.filter((x) => x.id !== id), { ...c, coluna }] : l; });
  useEffect(() => { const j = janela.current; if (cartao && j && !j.open) j.showModal(); if (!cartao && j?.open) j.close(); }, [cartao]);

  if (estado !== "pronto") return <main className="wrap analise"><Menu aba="/quadro" />{estado === "senha" ? <Entrada titulo="Meu quadro" entrar={entrar} msg={msg} /> : <p className="aviso">{msg || "Abrindo o quadro…"}</p>}</main>;

  const a = emp && itensDoCliente(emp.antes), g = emp && itensDoCliente(emp.agora), feitos = emp?.cartoes.filter((c) => c.coluna === "feito").length ?? 0;
  return <main className="wrap quadro"><Menu aba="/quadro" />
    {msg && <p className="aviso erro" role="alert">{msg}</p>}
    {!emp ? <div className="vazio"><h1>Nenhuma empresa no quadro</h1><p>Analise uma empresa e toque em Levar para o meu quadro. Cada problema vira um cartão com o passo a passo.</p><a className="btn" href="/">Analisar uma empresa</a></div> : <>
      <div className="barra-emp">
        <div><label htmlFor="emp">Empresa</label><select id="emp" value={sel} onChange={(e) => { setSel(e.target.value); setApagar(false); }}>{empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}{e.cidade && `, ${e.cidade}`}</option>)}</select></div>
        <a className="btn" href={`/?id=${encodeURIComponent(emp.id)}`}>Analisar de novo</a>
        <span className="salvo" aria-live="polite">{salvo === "salvando" ? "Salvando…" : salvo === "salvo" ? "Salvo" : ""}</span>
      </div>
      <div className="placar"><div className="feitos"><b>{feitos} de {emp.cartoes.length}</b><span>cartões feitos</span></div>
        {([["Nota geral", notaGeral(a!), notaGeral(g!)], ...LISTA.map((k) => [AREAS[k].nome, notaArea(a!, k), notaArea(g!, k)])] as [string, number | null, number | null][]).filter((l) => l[2] !== null).map(([t, x, y]) => <div key={t}><b>{emp.antes.data !== emp.agora.data && x !== null && <><s>{x}</s> </>}{y}</b><span>{t}</span></div>)}
        <small>{emp.antes.data === emp.agora.data ? `Ponto de partida: ${dataBr(emp.antes.data)}` : `${dataBr(emp.antes.data)} e ${dataBr(emp.agora.data)}`}</small></div>
      <div className="colunas">{COLS.map((k) => { const l = emp.cartoes.filter((c) => c.coluna === k); return <section key={k} className="coluna" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) mover(id, k); }}>
        <h2>{COLUNAS[k]} <span>{l.length}</span></h2>
        {l.map((c) => { const ok = c.passos.filter((p) => p.ok).length; return <button type="button" key={c.id} className="cartao" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)} onClick={() => setAberto(c.id)}>
          <small>{area(c.area)}</small><b>{c.titulo}</b>{c.passos.length > 0 && <><i><em style={{ width: `${(100 * ok) / c.passos.length}%` }} /></i><small>{ok} de {c.passos.length} passos</small></>}{c.nota && <small className="anot">{c.nota}</small>}</button>; })}
        {k === "fazer" && <form className="nova" onSubmit={(e) => { e.preventDefault(); if (!nova.trim()) return; cartoes((x) => [...x, { id: `meu-${Date.now()}`, titulo: nova.trim(), area: "meu", coluna: "fazer", passos: [], nota: "" }]); setNova(""); }}><input aria-label="Nova tarefa" placeholder="Nova tarefa" value={nova} maxLength={120} onChange={(e) => setNova(e.target.value)} /><button aria-label="Adicionar tarefa">Pôr</button></form>}
      </section>; })}</div>
      <div className="tirar">{apagar ? <><span>Tirar {emp.nome} do quadro? Os cartões e o histórico serão apagados.</span><button type="button" onClick={() => { const l = empresas.filter((e) => e.id !== sel); mudar(l); setSel(l[0]?.id ?? ""); setApagar(false); }}>Sim, apagar</button><button type="button" className="btn ghost" onClick={() => setApagar(false)}>Não</button></> : <button type="button" className="btn ghost" onClick={() => setApagar(true)}>Tirar empresa do quadro</button>}</div>
    </>}
    <dialog ref={janela} onClose={() => setAberto(null)} onClick={(e) => { if (e.target === janela.current) setAberto(null); }} aria-labelledby="tc">{cartao && <div className="dentro">
      <small>{area(cartao.area)}</small><h2 id="tc">{cartao.titulo}</h2>
      <div className="mover" role="group" aria-label="Coluna">{COLS.map((k) => <button type="button" key={k} aria-pressed={cartao.coluna === k} onClick={() => mover(cartao.id, k)}>{COLUNAS[k]}</button>)}</div>
      {cartao.passos.length > 0 && <><h3>Passo a passo</h3><ol>{cartao.passos.map((p, i) => <li key={i}><label><input type="checkbox" checked={p.ok} onChange={() => trocar(cartao.id, { passos: cartao.passos.map((x, j) => (j === i ? { ...x, ok: !x.ok } : x)) })} /><span>{p.t}</span></label></li>)}</ol></>}
      {modelos(cartao.id, emp!).length > 0 && <><h3>Textos prontos</h3>{modelos(cartao.id, emp!).map((m) => <details key={m.t} className="modelo"><summary>{m.t}</summary><pre>{m.texto}</pre><button type="button" onClick={() => navigator.clipboard.writeText(m.texto).then(() => setCopiado(m.t), () => setCopiado(""))}>{copiado === m.t ? "Copiado" : "Copiar"}</button></details>)}<p className="dica">Complete o que está entre colchetes.</p></>}
      <label htmlFor="nota">Anotações</label><textarea id="nota" value={cartao.nota} maxLength={2000} onChange={(e) => trocar(cartao.id, { nota: e.target.value })} />
      <div className="fecha">{cartao.area === "meu" && <button type="button" className="btn ghost" onClick={() => { cartoes((l) => l.filter((c) => c.id !== cartao.id)); setAberto(null); }}>Apagar tarefa</button>}<button type="button" onClick={() => setAberto(null)}>Fechar</button></div>
    </div>}</dialog>
  </main>;
}
