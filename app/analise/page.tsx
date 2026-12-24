"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AREAS, notaArea, notaGeral, num, prioridades, type Area, type Candidato, type Item, type Resultado, type Status } from "@/lib/analise";
import "./analise.css";

type Marca = { nome: string; contato: string; logo: string };
const PADRAO: Marca = { nome: "Braza Labz", contato: "", logo: "" };
const ROTULO: Record<Status, string> = { ok: "Certo", parcial: "Melhorar", ruim: "Corrigir", conferir: "Conferir" };
const visto = (i: Item) => (i.manual && i.status !== "conferir" ? "Conferido à mão no perfil." : i.achado);
async function post<T>(url: string, corpo: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({ erro: "O servidor não respondeu direito. Tente de novo." }));
  if (!r.ok) throw new Error(j.erro || "Algo deu errado. Tente de novo.");
  return j;
}

export default function Analise() {
  const [busca, setBusca] = useState("");
  const [lista, setLista] = useState<Candidato[] | null>(null);
  const [res, setRes] = useState<Resultado | null>(null);
  const [itens, setItens] = useState<Item[]>([]);
  const [modo, setModo] = useState<"trabalho" | "cliente">("trabalho");
  const [fase, setFase] = useState<"" | "buscando" | "analisando">("");
  const [erro, setErro] = useState("");
  const [site, setSite] = useState("");
  const [marca, setMarca] = useState<Marca>(PADRAO);
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { const m = localStorage.getItem("marca"); if (m) setMarca({ ...PADRAO, ...JSON.parse(m) }); } catch { /* sem armazenamento */ }
    const id = new URLSearchParams(location.search).get("id");
    if (id) analisar(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function salvarMarca(m: Marca) { setMarca(m); try { localStorage.setItem("marca", JSON.stringify(m)); } catch { /* sem armazenamento */ } }

  async function procurar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setFase("buscando"); setRes(null); setLista(null);
    try {
      const r = await post<{ empresas: Candidato[] }>("/api/empresas", { busca });
      if (r.empresas.length === 1) await analisar(r.empresas[0].id); else setLista(r.empresas);
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); }
  }
  async function analisar(id: string, siteManual?: string) {
    setErro(""); setFase("analisando");
    try {
      const r = await post<Resultado>("/api/analisar", { id, site: siteManual });
      // mantém o que já foi marcado à mão quando é a mesma empresa
      const antes = res?.perfil.id === r.perfil.id ? new Map(itens.filter((i) => i.manual).map((i) => [i.id, i.status])) : new Map<string, Status>();
      setItens(r.itens.map((i) => (i.manual && antes.has(i.id) ? { ...i, status: antes.get(i.id)! } : i)));
      setRes(r); setLista(null); setSite("");
      setTimeout(() => topo.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); }
  }
  const marcar = (id: string, s: Status) => setItens((l) => l.map((i) => (i.id === id ? { ...i, status: i.status === s ? "conferir" : s } : i)));
  function logo(f?: File) {
    if (!f) return;
    if (f.size > 1e6) return setErro("A logo precisa ter até 1 MB.");
    const r = new FileReader(); r.onload = () => salvarMarca({ ...marca, logo: String(r.result) }); r.readAsDataURL(f);
  }
  function pdf() {
    const t = document.title;
    document.title = `${modo === "cliente" ? "Diagnóstico" : "Plano de trabalho"} ${res!.perfil.nome}`.replace(/[^\p{L}\d ._-]/gu, "");
    window.print(); document.title = t;
  }

  return (
    <main className="wrap analise">
      <header className="nao-imprime">
        <div className="logo">Análise <span>Braza</span></div>
        <nav className="menu"><a href="/" className="on">Análise</a><a href="/radar">Achar empresas</a></nav>
      </header>
      <form className="busca nao-imprime" onSubmit={procurar}>
        <div><label htmlFor="b">Empresa e cidade, ou link do Google</label>
          <input id="b" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="ex: Padaria Central Barra Velha" required /></div>
        <button disabled={!!fase}>{fase === "buscando" ? "Buscando…" : fase === "analisando" ? "Analisando…" : "Analisar"}</button>
      </form>
      <div aria-live="polite" className="nao-imprime">
        {fase === "analisando" && <p className="aviso">Lendo o perfil, o site e os concorrentes…</p>}
        {erro && <p className="aviso erro">{erro}</p>}
        {lista && !lista.length && <p className="aviso">Não achei essa empresa. Tente o nome completo com a cidade.</p>}
      </div>
      {!!lista?.length && <section className="escolha nao-imprime"><h2>Qual delas?</h2>
        {lista.map((c) => <button key={c.id} type="button" disabled={!!fase} onClick={() => analisar(c.id)}><b>{c.nome}</b><small>{[c.categoria, c.endereco].filter(Boolean).join(" · ")}</small></button>)}
      </section>}

      {res && <div ref={topo}>
        {res.demo && <p className="aviso nao-imprime">Modo demonstração: a empresa abaixo é fictícia.</p>}
        <section className="painel nao-imprime">
          <div className="linha">
            <div className="abas" role="group" aria-label="Tipo de relatório">
              <button type="button" aria-pressed={modo === "trabalho"} onClick={() => setModo("trabalho")}>Para trabalhar</button>
              <button type="button" aria-pressed={modo === "cliente"} onClick={() => setModo("cliente")}>Para o cliente</button>
            </div>
            <button type="button" onClick={pdf}>Salvar em PDF</button>
          </div>
          <form className="linha" onSubmit={(e) => { e.preventDefault(); analisar(res.perfil.id, site); }}>
            <div className="cresce"><label htmlFor="s">{res.siteAnalisado ? "Analisar outro site" : "A empresa tem site? Cole aqui"}</label>
              <input id="s" value={site} onChange={(e) => setSite(e.target.value)} placeholder={res.siteAnalisado ?? "empresa.com.br"} required /></div>
            <button className="btn ghost" disabled={!!fase}>Analisar site</button>
          </form>
          {res.avisoSite && <p className="aviso">{res.avisoSite}</p>}
          {modo === "cliente" && <div className="linha">
            <div className="cresce"><label htmlFor="n">Quem apresenta</label><input id="n" value={marca.nome} onChange={(e) => salvarMarca({ ...marca, nome: e.target.value })} /></div>
            <div className="cresce"><label htmlFor="c">Contato no PDF</label><input id="c" value={marca.contato} onChange={(e) => salvarMarca({ ...marca, contato: e.target.value })} placeholder="WhatsApp ou Instagram" /></div>
            <label className="btn ghost arquivo">{marca.logo ? "Trocar logo" : "Pôr logo"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => logo(e.target.files?.[0])} /></label>
          </div>}
        </section>
        <Folha res={res} itens={itens} modo={modo} marca={marca} marcar={marcar} />
      </div>}
    </main>
  );
}

function Folha({ res, itens, modo, marca, marcar }: { res: Resultado; itens: Item[]; modo: "trabalho" | "cliente"; marca: Marca; marcar: (id: string, s: Status) => void }) {
  const p = res.perfil, cliente = modo === "cliente";
  const prio = useMemo(() => prioridades(itens), [itens]);
  const vistos = itens.filter((i) => i.status !== "conferir"), bons = vistos.filter((i) => i.status === "ok" && i.bom);
  const manuais = itens.filter((i) => i.manual);
  const outros = res.concorrentes.filter((c) => !c.proprio).slice(0, 5);
  const pos = res.concorrentes.findIndex((c) => c.proprio);
  return (
    <article className="folha">
      <div className="capa">
        <div className="capa-topo"><span>{cliente ? "Diagnóstico de presença no Google" : "Plano de trabalho"}</span>
          {cliente && (marca.logo ? <img src={marca.logo} alt={marca.nome} /> : <b>{marca.nome}</b>)}</div>
        <h1>{p.nome}</h1>
        <p>{[p.categoria, p.cidade].filter(Boolean).join(" · ")}</p>
        <div className="notas">
          <div className="geral"><strong>{notaGeral(itens)}</strong><span>de 100<br />{vistos.length} de {itens.length} itens vistos</span></div>
          <div className="barras">{(Object.keys(AREAS) as Area[]).map((a) => { const n = notaArea(itens, a); return (
            <div key={a}><span>{AREAS[a].nome}</span><i><em style={{ width: `${n ?? 0}%` }} /></i><b>{n ?? "sem dado"}</b></div>); })}</div>
        </div>
      </div>

      {!cliente && manuais.length > 0 && <section className="nao-imprime"><h2>Confira no perfil e marque</h2>
        <p className="apoio">O Google não entrega esses itens para nenhum sistema. {p.mapsUrl && <a href={p.mapsUrl} target="_blank" rel="noreferrer">Abrir o perfil</a>}</p>
        {manuais.map((i) => <div className="manual" key={i.id}><div><b>{i.titulo}</b><small>{i.achado}</small></div>
          <div className="simnao" role="group" aria-label={i.titulo}><button type="button" aria-pressed={i.status === "ok"} onClick={() => marcar(i.id, "ok")}>Tem</button><button type="button" aria-pressed={i.status === "ruim"} onClick={() => marcar(i.id, "ruim")}>Não tem</button></div></div>)}
      </section>}

      {cliente ? <>
        <section><h2>O que pode estar afastando clientes</h2>
          {prio.length ? prio.slice(0, 6).map((i) => <div className="ponto" key={i.id}><h3>{i.cliente.titulo}</h3><p>{i.cliente.causa}</p></div>) : <p>Nenhum problema encontrado nos itens vistos.</p>}
          {prio.length > 6 && <p className="apoio">E mais {prio.length - 6} {prio.length === 7 ? "ponto" : "pontos"} para melhorar.</p>}
        </section>
        {bons.length > 0 && <section><h2>O que já está bom</h2><ul className="bons">{bons.slice(0, 8).map((i) => <li key={i.id}>{i.bom}</li>)}</ul></section>}
      </> : <>
        <section><h2>Por onde começar</h2>{prio.length ? <ol className="prio">{prio.slice(0, 5).map((i) => <li key={i.id}><b>{i.titulo}</b><p>{visto(i)}</p><p className="fazer">{i.acao}</p></li>)}</ol> : <p>Nada a corrigir nos itens vistos.</p>}</section>
        {(Object.keys(AREAS) as Area[]).map((a) => { const l = itens.filter((i) => i.area === a); return l.length > 0 && <section key={a}><h2>{AREAS[a].nome}</h2>
          {l.map((i) => <div className="item" key={i.id}><span className={`selo ${i.status}`}>{ROTULO[i.status]}</span><div><b>{i.titulo}</b><p>{visto(i)}</p>{(i.status === "ruim" || i.status === "parcial") && <p className="fazer">{i.acao}</p>}</div></div>)}</section>; })}
      </>}

      {outros.length > 0 && <section><h2>Quem disputa o mesmo cliente</h2>
        <p className="apoio">Empresas que o Google devolve para "{res.consulta}".{!cliente && (pos >= 0 ? ` Esta empresa veio em ${pos + 1}º, posição aproximada: muda conforme o lugar de quem busca.` : ` Esta empresa não veio entre as ${res.concorrentes.length} primeiras. É aproximado: muda conforme o lugar de quem busca.`)}</p>
        <table><thead><tr><th>Empresa</th><th>Nota</th><th>Avaliações</th></tr></thead><tbody>
          <tr className="eu"><td>{p.nome}</td><td>{p.nota === null ? "sem nota" : num(p.nota)}</td><td>{p.avaliacoes}</td></tr>
          {outros.map((c) => <tr key={c.id}><td>{c.nome}</td><td>{c.nota === null ? "sem nota" : num(c.nota)}</td><td>{c.avaliacoes}</td></tr>)}</tbody></table></section>}
      <footer>{cliente && <p><b>{marca.nome}</b>{marca.contato && ` · ${marca.contato}`}</p>}
        <p>Dados do perfil: Google Maps, em {new Date().toLocaleDateString("pt-BR")}. A nota é um critério próprio desta análise, não é uma nota do Google.</p></footer>
    </article>
  );
}
