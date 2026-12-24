"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { mesAntes, ORIGENS, resumoMes, TETO, type Contagem } from "@/lib/cliques";
import { Menu } from "@/componentes/menu";
import { Entrada, usarQuadro } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
const nomeMes = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
export default function Resultados() {
  const { estado, quadro, msg, entrar } = usarQuadro();
  const [c, setC] = useState<Contagem | null>(null), [erro, setErro] = useState(""), [emp, setEmp] = useState(""), [mes, setMes] = useState(new Date().toLocaleDateString("sv-SE").slice(0, 7));
  const [f, setF] = useState({ empresa: "", origem: "Site", tel: "", msg: "Olá! Quero saber mais sobre os serviços." }), [copiado, setCopiado] = useState(""), [apagar, setApagar] = useState("");
  useEffect(() => { if (estado === "pronto") api<Contagem>("/api/links").then(setC, (e) => setErro(e.message)); }, [estado]);
  if (estado !== "pronto" || !c) return <main className="wrap analise"><Menu aba="/resultados" />{estado === "senha" ? <Entrada titulo="Resultados" entrar={entrar} msg={msg} /> : <p className="aviso">{erro || msg || "Abrindo…"}</p>}</main>;
  const nomes = [...new Set([...quadro.empresas.map((e) => e.nome), ...(quadro.leads ?? []).filter((l) => l.etapa === "cliente").map((l) => l.nome)])], com = [...new Set(c.links.map((l) => l.empresa))].sort(), sel = com.includes(emp) ? emp : com[0] ?? "";
  const enviar = async (b: unknown) => { setErro(""); try { setC(await api<Contagem>("/api/links", b)); return true; } catch (e) { setErro((e as Error).message); return false; } };
  const r = resumoMes(c, sel, mes), a = resumoMes(c, sel, mesAntes(mes)), dias = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate(), max = Math.max(1, ...Object.values(r.porDia)), uso = c.mes[mes] ?? 0;
  return <main className="wrap analise"><Menu aba="/resultados" />{erro && <p className="aviso erro" role="alert">{erro}</p>}
    <section className="painel nao-imprime"><h1 className="tit">Links de WhatsApp que contam os cliques</h1>
      <form className="linha" onSubmit={async (e) => { e.preventDefault(); if (await enviar(f)) setEmp(f.empresa.trim()); }}>
        <div className="cresce"><label htmlFor="e">Empresa</label><input id="e" list="emps" required maxLength={200} value={f.empresa} onChange={(e) => { const n = e.target.value, x = quadro.empresas.find((y) => y.nome === n)?.tel; setF({ ...f, empresa: n, tel: x || f.tel }); }} /><datalist id="emps">{nomes.map((n) => <option key={n} value={n} />)}</datalist></div>
        <div className="cresce"><label htmlFor="t">WhatsApp da empresa</label><input id="t" type="tel" required maxLength={40} value={f.tel} onChange={(e) => setF({ ...f, tel: e.target.value })} placeholder="(47) 90000-0000" /></div>
        <div className="cresce"><label htmlFor="o">Onde o link vai ficar</label><select id="o" value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value })}>{ORIGENS.map((o) => <option key={o}>{o}</option>)}</select></div>
        <div className="cresce" style={{ flexBasis: "60%" }}><label htmlFor="m">Mensagem pronta</label><input id="m" maxLength={500} value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} /></div><button>Criar link</button></form>
      <p className="dica">Crie um link para cada lugar. Assim você sabe de onde vêm os contatos.</p>
      {c.links.length > 0 && <ul className="links">{c.links.map((l) => { const u = `${location.origin}/w/${l.cod}`; return <li key={l.cod}><div><b>{l.empresa}</b><small>{l.origem}: {u.replace(/^https?:\/\//, "")}</small></div><button type="button" className="btn ghost" onClick={() => navigator.clipboard.writeText(u).then(() => setCopiado(l.cod), () => setErro("O navegador não deixou copiar."))}>{copiado === l.cod ? "Copiado" : "Copiar"}</button><button type="button" className="btn ghost" onClick={async () => { if (apagar !== l.cod) return setApagar(l.cod); await enviar({ apagar: l.cod }); setApagar(""); }}>{apagar === l.cod ? "Confirmar" : "Apagar"}</button></li>; })}</ul>}
      {uso >= TETO * 0.8 && <p className="aviso">Neste mês já foram contados {uso} de {TETO} cliques. Ao chegar no limite, os links continuam funcionando, mas param de contar até o mês seguinte.</p>}
      {sel && <div className="linha"><div className="cresce"><label htmlFor="es">Relatório de</label><select id="es" value={sel} onChange={(e) => setEmp(e.target.value)}>{com.map((x) => <option key={x}>{x}</option>)}</select></div><div className="cresce"><label htmlFor="me">Mês</label><input id="me" type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} /></div><button type="button" onClick={() => { const t = document.title; document.title = `Resultados ${sel} ${mes}`.replace(/[^\p{L}\d ._-]/gu, ""); window.print(); document.title = t; }}>Salvar em PDF</button></div>}
    </section>
    {sel && <article className="folha"><div className="capa"><div className="capa-topo"><span>Resultados do mês</span><b>Braza Labz</b></div><h1>{sel}</h1><p>{nomeMes(mes)}</p><div className="notas"><div className="geral"><strong>{r.total}</strong><span>{r.total === 1 ? "clique" : "cliques"} para<br />chamar no WhatsApp</span></div></div></div>
      <section><h2>Comparação</h2><p>{a.total ? `No mês anterior foram ${a.total}. ${r.total === a.total ? "O número se manteve." : `São ${Math.abs(r.total - a.total)} ${r.total > a.total ? "a mais" : "a menos"} neste mês.`}` : "Ainda não há dados do mês anterior para comparar."}</p></section>
      <section><h2>De onde vieram</h2>{r.total ? <div className="barrasv">{Object.entries(r.porOrigem).sort((x, y) => y[1] - x[1]).map(([o, n]) => <div key={o}><span>{o}</span><i><em style={{ width: `${(100 * n) / r.total}%` }} /></i><b>{n}</b><small>{Math.round((100 * n) / r.total)}%</small></div>)}</div> : <p>Nenhum clique contado neste mês.</p>}</section>
      {r.total > 0 && <section><h2>Dia a dia</h2><div className="dias" role="img" aria-label={Object.entries(r.porDia).sort().map(([d, n]) => `dia ${Number(d.slice(8))}: ${n}`).join("; ")}>{Array.from({ length: dias }, (_, i) => { const n = r.porDia[`${mes}-${String(i + 1).padStart(2, "0")}`] ?? 0; return <span key={i} title={`Dia ${i + 1}: ${n}`}><i style={{ height: `${(100 * n) / max}%` }} /><small>{(i + 1) % 5 === 0 || i === 0 ? i + 1 : ""}</small></span>; })}</div><p className="apoio">O dia mais movimentado teve {max} {max === 1 ? "clique" : "cliques"}.</p></section>}
      <footer><p>Conta os cliques nos links de WhatsApp criados para a empresa. Um clique mostra interesse, mas nem todo clique vira conversa. Robôs conhecidos e cliques repetidos em poucos minutos são descartados.</p></footer></article>}
  </main>;
}
