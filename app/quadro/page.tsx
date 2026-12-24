"use client";
import { useEffect, useRef, useState } from "react";
import { AREAS, notaArea, notaGeral, type Area } from "@/lib/analise";
import { api, ErroApi, lerQuadro, salvarQuadro, type Guardado } from "@/lib/api";
import { itensDoCliente } from "@/lib/link";
import { COLUNAS, type Cartao, type Coluna, type Empresa } from "@/lib/quadro";
import { dataBr } from "@/componentes/antesdepois";
import { LISTA } from "@/componentes/capa";
import { Menu } from "@/componentes/menu";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";

const COLS = Object.keys(COLUNAS) as Coluna[];
const area = (a: Cartao["area"]) => (a === "meu" ? "Minha tarefa" : AREAS[a as Area].nome);

export default function Quadro() {
  const [estado, setEstado] = useState<"carregando" | "senha" | "pronto">("carregando");
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [sel, setSel] = useState("");
  const [aberto, setAberto] = useState<string | null>(null);
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [msg, setMsg] = useState("");
  const [salvo, setSalvo] = useState<"" | "salvando" | "salvo">("");
  const [nova, setNova] = useState("");
  const [apagar, setApagar] = useState(false);
  const versao = useRef<string | null>(null), pendente = useRef<Empresa[] | null>(null), gravando = useRef(false), relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const janela = useRef<HTMLDialogElement>(null);

  async function carregar() {
    try {
      const g: Guardado = await lerQuadro(); versao.current = g.versao; setEmpresas(g.quadro.empresas);
      const id = new URLSearchParams(location.search).get("id");
      setSel((s) => [s, id].find((x) => x && g.quadro.empresas.some((e) => e.id === x)) ?? g.quadro.empresas[0]?.id ?? ""); setEstado("pronto");
    } catch (e) { if (e instanceof ErroApi && e.status === 401) setEstado("senha"); else { setMsg((e as Error).message); setEstado("pronto"); } }
  }
  useEffect(() => { carregar(); }, []);
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (pendente.current || gravando.current) e.preventDefault(); }; addEventListener("beforeunload", f); return () => removeEventListener("beforeunload", f); }, []);

  async function enviar() {
    if (gravando.current || !pendente.current) return;
    gravando.current = true; const lote = pendente.current; pendente.current = null;
    try { versao.current = (await salvarQuadro({ quadro: { empresas: lote }, versao: versao.current })).versao; setSalvo("salvo"); setMsg(""); }
    catch (e) {
      setMsg((e as Error).message); setSalvo("");
      if (e instanceof ErroApi && e.status === 409) { pendente.current = null; await carregar(); }
      else if (e instanceof ErroApi && e.status === 401) { pendente.current ??= lote; setEstado("senha"); }
      else { pendente.current ??= lote; setMsg("Não consegui salvar. Vou tentar de novo em alguns segundos."); clearTimeout(relogio.current); relogio.current = setTimeout(enviar, 6000); }
    }
    finally { gravando.current = false; if (pendente.current && !relogio.current) enviar(); }
  }
  function mudar(l: Empresa[]) { setEmpresas(l); pendente.current = l; setSalvo("salvando"); clearTimeout(relogio.current); relogio.current = setTimeout(() => { relogio.current = undefined; enviar(); }, 600); }
  const emp = empresas.find((e) => e.id === sel), cartao = emp?.cartoes.find((c) => c.id === aberto);
  const cartoes = (f: (l: Cartao[]) => Cartao[]) => mudar(empresas.map((e) => (e.id === sel ? { ...e, cartoes: f(e.cartoes) } : e)));
  const trocar = (id: string, p: Partial<Cartao>) => cartoes((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const mover = (id: string, coluna: Coluna) => cartoes((l) => { const c = l.find((x) => x.id === id); return c ? [...l.filter((x) => x.id !== id), { ...c, coluna }] : l; });
  useEffect(() => { const j = janela.current; if (cartao && j && !j.open) j.showModal(); if (!cartao && j?.open) j.close(); }, [cartao]);

  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    try { await api("/api/entrar", { senha }); setSenha(""); if (pendente.current) { setEstado("pronto"); enviar(); } else await carregar(); } catch (x) { setMsg((x as Error).message); }
  }
  if (estado !== "pronto") return <main className="wrap analise"><Menu aba="quadro" />{estado === "carregando" ? <p className="aviso">Abrindo o quadro…</p> :
    <form className="entrar" onSubmit={entrar}><h1>Meu quadro</h1><p>Esta parte é só sua. A senha é pedida uma vez em cada aparelho.</p><label htmlFor="senha">Senha</label><input id="senha" type={ver ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus /><label className="ver"><input type="checkbox" checked={ver} onChange={() => setVer(!ver)} /> Mostrar a senha</label><button>Entrar</button>{msg && <p className="aviso erro" role="alert">{msg}</p>}</form>}</main>;

  const a = emp && itensDoCliente(emp.antes), g = emp && itensDoCliente(emp.agora), feitos = emp?.cartoes.filter((c) => c.coluna === "feito").length ?? 0;
  return <main className="wrap quadro"><Menu aba="quadro" />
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
      <label htmlFor="nota">Anotações</label><textarea id="nota" value={cartao.nota} maxLength={2000} onChange={(e) => trocar(cartao.id, { nota: e.target.value })} />
      <div className="fecha">{cartao.area === "meu" && <button type="button" className="btn ghost" onClick={() => { cartoes((l) => l.filter((c) => c.id !== cartao.id)); setAberto(null); }}>Apagar tarefa</button>}<button type="button" onClick={() => setAberto(null)}>Fechar</button></div>
    </div>}</dialog>
  </main>;
}
