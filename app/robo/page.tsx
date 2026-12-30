"use client";
import { useEffect, useState } from "react";
import { num } from "@/lib/analise";
import { api, ErroApi } from "@/lib/api";
import { linkZap } from "@/lib/leads";
import { contatoDe } from "@/lib/previa";
import { CUSTO, mensagem, type Ficha, type RoboTela } from "@/lib/robo";
import { SiteDe } from "@/componentes/empresas";
import { Menu } from "@/componentes/menu";
import { BotaoPrevia } from "@/componentes/previa";
import { Entrada } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
import "@/componentes/robo.css";
const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const br = (d: string) => d.split("-").reverse().slice(0, 2).join("/");
const cor = (n: number) => (n < 50 ? "baixo" : n < 75 ? "medio" : "alto");
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export default function PaginaRobo() {
  const [r, setR] = useState<RoboTela | null>(null), [senha, setSenha] = useState(false), [msg, setMsg] = useState(""), [indo, setIndo] = useState(""), [copiado, setCopiado] = useState("");
  const [nicho, setNicho] = useState(""), [cidade, setCidade] = useState("");
  const [aviso, setAviso] = useState<"" | "pode" | "ligado" | "bloqueado" | "iphone" | "nao">("");
  const ver = () => api<RoboTela>("/api/robo").then((x) => { setR(x); setSenha(false); }).catch((x) => { if (x instanceof ErroApi && x.status === 401) setSenha(true); else setMsg((x as Error).message); });
  useEffect(() => { ver(); }, []);
  useEffect(() => { (async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setAviso(/iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "nao");
    if (Notification.permission === "denied") return setAviso("bloqueado");
    const s = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription(); setAviso(s ? "ligado" : "pode");
  })().catch(() => setAviso("nao")); }, []);
  async function pedir(acao: string, corpo: object = {}) {
    setMsg(""); setIndo(acao);
    try { setR(await api<RoboTela>("/api/robo", { acao, ...corpo })); return true; } catch (x) { if (x instanceof ErroApi && x.status === 401) setSenha(true); else setMsg((x as Error).message); return false; } finally { setIndo(""); }
  }
  async function entrar(s: string) { setMsg(""); try { await api("/api/entrar", { senha: s }); await ver(); } catch (x) { setMsg((x as Error).message); } }
  async function ligarAviso() {
    setMsg("");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setAviso(Notification.permission === "denied" ? "bloqueado" : "pode");
      await navigator.serviceWorker.register("/aviso.js"); const reg = await navigator.serviceWorker.ready, { chave } = await api<{ chave: string }>("/api/robo", { acao: "chave" });
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(chave) });
      if (await pedir("avisar", { assinatura: s.toJSON() })) setAviso("ligado"); else await s.unsubscribe();
    } catch { setMsg("Não consegui ligar o aviso neste aparelho. Tente pelo Chrome."); }
  }
  async function desligarAviso() { const s = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription(); if (s) { await pedir("nao-avisar", { endpoint: s.endpoint }); await s.unsubscribe(); } setAviso("pode"); }
  if (senha) return <main className="wrap analise"><Menu aba="/robo" /><Entrada titulo="Robô de prospecção" entrar={entrar} msg={msg} /></main>;
  if (!r) return <main className="wrap analise"><Menu aba="/robo" /><p className="aviso">{msg || "Abrindo o robô…"}</p></main>;
  const ajustar = (p: Partial<{ ligado: boolean; porDia: number; alvos: { nicho: string; cidade: string }[] }>) => pedir("ajustar", { ligado: r.ligado, porDia: r.porDia, alvos: r.alvos.map(({ nicho: n, cidade: c }) => ({ nicho: n, cidade: c })), ...p });
  const copiar = (f: Ficha) => navigator.clipboard.writeText(mensagem(f)).then(() => setCopiado(f.id), () => setCopiado(""));
  const ocupado = !!indo;
  return <main className="wrap quadro robo"><Menu aba="/robo" />
    {msg && <p className="aviso erro" role="alert">{msg}</p>}
    {!r.serper && <p className="aviso erro">O robô busca as empresas pelo Serper, que ainda não está ligado. <a href="/celular">Ligar agora</a></p>}
    <div className="robo-topo"><div><h1>{r.lista.length ? `${r.lista.length} ${r.lista.length === 1 ? "empresa esperando" : "empresas esperando"} você` : "Nenhuma empresa esperando"}</h1>
      <p>{r.ligado ? "O robô trabalha todo dia entre 8h e 9h." : "O robô está desligado."} {r.ultimo && <>Última vez em {quando(r.ultimo.em)}: {r.ultimo.recado}</>}</p></div>
      <button type="button" disabled={ocupado || r.rodando || !r.serper} onClick={() => pedir("rodar")}>{indo === "rodar" || r.rodando ? "Buscando, pode levar 1 minuto…" : "Buscar agora"}</button></div>

    {r.lista.length > 0 && <ul className="fichas">{[...r.lista].sort((a, b) => b.dia.localeCompare(a.dia)).map((f) => { const c = contatoDe(f.tel), texto = mensagem(f); return <li key={f.id}>
      <div className="ficha-nome"><h2>{f.nome}</h2><small>{[f.categoria, f.endereco, `achada em ${br(f.dia)}`].filter(Boolean).join(" · ")}</small></div>
      <dl><dt>Google</dt><dd><span className="situacao">{f.google.nota !== null && <span className={`score ${cor(f.google.nota)}`}>Google: {f.google.nota} de 100</span>}<span>{f.nota === null ? "Sem nota" : `Nota ${num(f.nota)}`}, {f.avaliacoes} {f.avaliacoes === 1 ? "avaliação" : "avaliações"}</span>{f.google.falhas.length > 0 && <span className="motivo">{f.google.falhas.join(". ")}.</span>}</span></dd>
        <dt>Site</dt><dd><SiteDe s={f.site} /></dd></dl>
      <div className="recado"><p>{texto}</p><button type="button" className="btn ghost" onClick={() => copiar(f)}>{copiado === f.id ? "Copiada" : "Copiar"}</button></div>
      <div className="acoes">{f.tel ? <><a className="btn" href={linkZap(f.tel, texto)} target="_blank" rel="noreferrer">Abordar no WhatsApp</a>{c.tipo === "fone" && <a className="btn ghost" href={c.href}>Ligar para {f.tel}</a>}</> : <span className="dica">Sem telefone no perfil</span>}
        <BotaoPrevia className="btn ghost" de={{ ...f, cidade: "" }} /><a className="btn ghost" href={`/?id=${encodeURIComponent(f.id)}&termo=${encodeURIComponent(`${f.nicho} em ${f.cidade}`)}`} target="_blank">Relatório completo</a>{f.url && <a className="btn ghost" href={f.url} target="_blank" rel="noreferrer">Ver no Maps</a>}</div>
      {c.tipo === "fone" && <p className="dica">É telefone fixo. Pode não ter WhatsApp.</p>}
      <div className="destino"><button type="button" className="btn ghost" disabled={ocupado} onClick={() => pedir("guardar", { id: f.id, abordado: true })}>Já abordei</button><button type="button" className="btn ghost" disabled={ocupado} onClick={() => pedir("guardar", { id: f.id })}>Guardar no funil</button><button type="button" className="btn ghost" disabled={ocupado} onClick={() => pedir("tirar", { id: f.id })}>Não serve</button></div></li>; })}</ul>}

    <section className="ajustes"><h2>O que o robô procura</h2>
      <ul>{r.alvos.map((v, i) => <li key={`${v.nicho}|${v.cidade}`}><span><b>{v.nicho}</b> em {v.cidade}<small>{v.fim && !v.faltam ? "Acabou: todas já passaram por aqui" : v.faltam ? `${v.faltam} ainda para olhar` : i ? "Na fila" : "Começa na próxima busca"}</small></span><button type="button" className="btn ghost" disabled={ocupado || r.alvos.length === 1} aria-label={`Tirar ${v.nicho} em ${v.cidade}`} onClick={() => ajustar({ alvos: r.alvos.filter((_, j) => j !== i) })}>Tirar</button></li>)}</ul>
      <form onSubmit={async (e) => { e.preventDefault(); if (await ajustar({ alvos: [...r.alvos, { nicho, cidade }] })) setNicho(""); }}>
        <div><label htmlFor="rn">Nicho</label><input id="rn" value={nicho} minLength={2} maxLength={80} required onChange={(e) => setNicho(e.target.value)} placeholder="ex: dentista" /></div>
        <div><label htmlFor="rc">Cidade</label><input id="rc" value={cidade} minLength={2} maxLength={80} required onChange={(e) => setCidade(e.target.value)} placeholder="ex: Barra Velha, SC" /></div>
        <button disabled={ocupado}>Pôr na fila</button></form>
      <p className="dica">Quando um acaba, o robô passa para o próximo da fila.</p>
      <div className="opcoes"><div><label htmlFor="rq">Empresas por dia</label><select id="rq" value={r.porDia} disabled={ocupado} onChange={(e) => ajustar({ porDia: Number(e.target.value) })}>{[5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}</select></div>
        <button type="button" className="btn ghost" disabled={ocupado} onClick={() => ajustar({ ligado: !r.ligado })}>{r.ligado ? "Desligar o robô" : "Ligar o robô"}</button>
        {aviso === "pode" && <button type="button" className="btn ghost" disabled={ocupado} onClick={ligarAviso}>Avisar neste aparelho</button>}{aviso === "ligado" && <button type="button" className="btn ghost" disabled={ocupado} onClick={desligarAviso}>Parar de avisar neste aparelho</button>}</div>
      {aviso === "iphone" && <p className="dica">Para receber o aviso no iPhone: toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o robô por lá.</p>}
      {aviso === "bloqueado" && <p className="dica">As notificações deste site estão bloqueadas no navegador. Libere nas configurações do site para receber o aviso.</p>}
      <p className="dica">Consultas do Serper gastas pelo robô neste mês: {r.gasto.n}. Cada lista do Google gasta {CUSTO}, e o robô usa no máximo 9 por dia. A leitura dos sites não gasta. A nota do Google aqui usa o que a lista mostra: avaliações, nota, horário, telefone e site. O relatório completo, com avaliações e posições no mapa, só roda quando você abre a empresa.</p></section>
  </main>;
}
