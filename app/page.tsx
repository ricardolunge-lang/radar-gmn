"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Candidato, Item, Resultado, Status } from "@/lib/analise";
import { codificar, montarDados } from "@/lib/link";
import { RelatorioCliente } from "@/componentes/cliente";
import { RelatorioTrabalho } from "@/componentes/trabalho";
import "@/componentes/analise.css";

type Marca = { nome: string; contato: string; logo: string };
const PADRAO: Marca = { nome: "Braza Labz", contato: "", logo: "" };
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
  const [aviso, setAviso] = useState("");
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
    setErro(""); setAviso(""); setFase("analisando");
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
  const dados = useMemo(() => (res ? montarDados(res, itens, marca) : null), [res, itens, marca]);
  const faltaConferir = itens.filter((i) => i.manual && i.status === "conferir").length;
  async function link() { return `${location.origin}/relatorio#${await codificar(dados!)}`; }
  async function copiar() {
    try { await navigator.clipboard.writeText(await link()); setAviso("Link copiado. É só colar na conversa com o cliente."); }
    catch { setAviso("O navegador não deixou copiar. Use o botão Abrir relatório e copie o endereço."); }
  }
  async function whats() {
    const janela = window.open("", "_blank");
    const d = (res!.perfil.telefone ?? "").replace(/\D/g, "").replace(/^0+/, "");
    const n = d.length === 10 || d.length === 11 ? `55${d}` : d.length > 11 ? d : "";
    const txt = `Olá! Preparei uma análise de como a ${res!.perfil.nome} aparece no Google, com sugestões do que melhorar. Dá uma olhada: ${await link()}`;
    const u = `https://wa.me/${n}?text=${encodeURIComponent(txt)}`;
    if (janela) { janela.opener = null; janela.location.href = u; } else location.href = u;
  }
  async function abrir() { const j = window.open("", "_blank"); const u = await link(); if (j) { j.opener = null; j.location.href = u; } else location.href = u; }
  function pdf() {
    const t = document.title;
    document.title = `${modo === "cliente" ? "Análise" : "Plano de trabalho"} ${res!.perfil.nome}`.replace(/[^\p{L}\d ._-]/gu, "");
    window.print(); document.title = t;
  }

  return (
    <main className="wrap analise">
      <header className="nao-imprime">
        <div className="logo">Análise <span>Braza</span></div>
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
          {modo === "cliente" && <>
            {faltaConferir > 0 && <p className="aviso">Antes de enviar: {faltaConferir === 1 ? "falta 1 item" : `faltam ${faltaConferir} itens`} para conferir no perfil. Marque em Para trabalhar. Sem isso, eles ficam de fora do relatório.</p>}
            <div className="linha envio">
              <button type="button" onClick={whats}>Enviar pelo WhatsApp</button>
              <button type="button" className="btn ghost" onClick={copiar}>Copiar link</button>
              <button type="button" className="btn ghost" onClick={abrir}>Abrir relatório</button>
            </div>
            <p className="dica" aria-live="polite">{aviso || "O WhatsApp abre com a mensagem pronta. Você confere e envia."}</p></>}
          <form className="linha" onSubmit={(e) => { e.preventDefault(); analisar(res.perfil.id, site); }}>
            <div className="cresce"><label htmlFor="s">{res.siteAnalisado ? "Analisar outro site" : "A empresa tem site? Cole aqui"}</label>
              <input id="s" value={site} onChange={(e) => setSite(e.target.value)} placeholder={res.siteAnalisado ?? "empresa.com.br"} required /></div>
            <button className="btn ghost" disabled={!!fase}>Analisar site</button>
          </form>
          {res.avisoSite && <p className="aviso">{res.avisoSite}</p>}
          {modo === "cliente" && <div className="linha">
            <div className="cresce"><label htmlFor="n">Quem apresenta</label><input id="n" value={marca.nome} onChange={(e) => salvarMarca({ ...marca, nome: e.target.value })} /></div>
            <div className="cresce"><label htmlFor="c">Seu contato</label><input id="c" value={marca.contato} onChange={(e) => salvarMarca({ ...marca, contato: e.target.value })} placeholder="WhatsApp ou Instagram" /></div>
            <label className="btn ghost arquivo">{marca.logo ? "Trocar logo" : "Pôr logo"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => logo(e.target.files?.[0])} /></label>
          </div>}
        </section>
        {modo === "cliente" ? <RelatorioCliente d={dados!} logo={marca.logo} /> : <RelatorioTrabalho res={res} itens={itens} marcar={marcar} />}
      </div>}
    </main>
  );
}
