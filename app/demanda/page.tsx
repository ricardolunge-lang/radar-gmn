"use client";
import { useState } from "react";
import { gerarTermos, lerPlanilha, NICHOS, total, type Demanda } from "@/lib/demanda";
import { CIDADES } from "@/lib/precos";
import { Menu } from "@/componentes/menu";
import { Entrada, usarQuadro } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
export default function Buscas() {
  const { estado, quadro, mudar, msg, salvo, entrar } = usarQuadro();
  const [nicho, setNicho] = useState("Dentista"), [cid, setCid] = useState("Barra Velha"), [serv, setServ] = useState(NICHOS.Dentista.join("\n"));
  const [cola, setCola] = useState(""), [lidos, setLidos] = useState<[string, number][] | null>(null), [aviso, setAviso] = useState(""), [ver, setVer] = useState("");
  if (estado !== "pronto") return <main className="wrap analise"><Menu aba="/demanda" />{estado === "senha" ? <Entrada titulo="Buscas do nicho" entrar={entrar} msg={msg} /> : <p className="aviso">{msg || "Abrindo…"}</p>}</main>;
  const termos = gerarTermos(serv.split("\n"), cid), lista = quadro.demandas ?? [], aberta = lista.find((d) => d.id === ver);
  const ler = (t: string) => { const l = lerPlanilha(t); setLidos(l.length ? l : null); setAviso(l.length ? "" : "Não achei termos com número de buscas nesse conteúdo."); };
  async function arquivo(f?: File) { if (!f) return; if (f.size > 5e6) return setAviso("O arquivo é grande demais."); const b = new Uint8Array(await f.arrayBuffer()), u16 = (b[0] === 0xff && b[1] === 0xfe) || (b.length > 3 && b[1] === 0 && b[3] === 0); ler(new TextDecoder(u16 ? "utf-16le" : "utf-8").decode(b)); }
  return <main className="wrap analise"><Menu aba="/demanda" />{msg && <p className="aviso erro">{msg}</p>}
    <section className="painel"><h1 className="tit">Quantas pessoas buscam o serviço</h1>
      <div className="linha"><div className="cresce"><label htmlFor="ni">Nicho</label><input id="ni" list="nichos" value={nicho} maxLength={100} onChange={(e) => { setNicho(e.target.value); if (NICHOS[e.target.value]) setServ(NICHOS[e.target.value].join("\n")); }} /><datalist id="nichos">{Object.keys(NICHOS).map((n) => <option key={n} value={n} />)}</datalist></div><div className="cresce"><label htmlFor="ci">Cidade</label><input id="ci" list="cids" value={cid} maxLength={100} onChange={(e) => setCid(e.target.value)} /><datalist id="cids">{Object.keys(CIDADES).map((n) => <option key={n} value={n} />)}</datalist></div></div>
      <div><label htmlFor="se">Serviços, um por linha</label><textarea id="se" rows={6} value={serv} onChange={(e) => setServ(e.target.value)} /></div>
      <ol className="etapas"><li><button type="button" onClick={() => navigator.clipboard.writeText(termos.join("\n")).then(() => setAviso(`${termos.length} termos copiados.`), () => setAviso("O navegador não deixou copiar."))}>Copiar {termos.length} termos</button></li>
        <li>Abra o <a href="https://ads.google.com/aw/keywordplanner/home" target="_blank" rel="noreferrer">Planejador de palavras-chave</a>, com a sua conta do Google Ads. Escolha a opção de ver volume de pesquisa e cole os termos.</li><li>Troque o local para {cid || "a cidade"} e baixe o arquivo das métricas históricas em .csv.</li>
        <li><label className="btn ghost arquivo">Enviar o arquivo<input type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => { arquivo(e.target.files?.[0]); e.target.value = ""; }} /></label></li></ol>
      <details><summary>Prefiro colar os números</summary><textarea rows={4} value={cola} placeholder={"dentista barra velha 390\nimplante dentário 90"} onChange={(e) => setCola(e.target.value)} /><button type="button" className="btn ghost" onClick={() => ler(cola)}>Ler</button></details>
      {aviso && <p className="dica" aria-live="polite">{aviso}</p>}
      {lidos && <div className="linha"><p className="sug"><b>{total({ termos: lidos }).toLocaleString("pt-BR")}</b> buscas por mês em {lidos.length} termos. O maior é "{lidos[0][0]}", com {lidos[0][1].toLocaleString("pt-BR")}.</p><button type="button" onClick={() => { const d: Demanda = { id: `d${Date.now()}`, nicho: nicho.trim() || "Nicho", cidade: cid.trim(), data: new Date().toLocaleDateString("sv-SE"), termos: lidos }; mudar({ ...quadro, demandas: [d, ...lista] }); setLidos(null); setVer(d.id); }}>Guardar</button></div>}
      <p className="dica" aria-live="polite">{salvo === "salvando" ? "Salvando…" : salvo === "salvo" ? "Salvo" : ""}</p></section>
    {lista.length > 0 && <section><h2>Guardadas</h2><div className="guardadas">{lista.map((d) => <button type="button" key={d.id} aria-pressed={ver === d.id} onClick={() => setVer(ver === d.id ? "" : d.id)}><b>{d.nicho}, {d.cidade}</b><small>{total(d).toLocaleString("pt-BR")} buscas por mês, em {d.data.split("-").reverse().join("/")}</small></button>)}</div>
      {aberta && <article className="folha" style={{ marginTop: 16 }}><section style={{ paddingBottom: 28 }}><h2>{aberta.nicho}, {aberta.cidade}</h2><div className="barrasv">{aberta.termos.slice(0, 25).map(([t, v]) => <div key={t}><span>{t}</span><i><em style={{ width: `${(100 * v) / aberta.termos[0][1]}%` }} /></i><b>{v.toLocaleString("pt-BR")}</b><small>por mês</small></div>)}</div><p className="apoio nota-ad">Para mostrar ao cliente, escolha esta busca na análise, em Para o cliente.</p><button type="button" className="leve" onClick={() => { mudar({ ...quadro, demandas: lista.filter((x) => x.id !== aberta.id) }); setVer(""); }}>Apagar esta busca</button></section></article>}</section>}
  </main>;
}
