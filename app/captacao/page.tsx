"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { notaGeral, num, prioridades, type Resultado } from "@/lib/analise";
import { api } from "@/lib/api";
import { pedir, temExtensao, type Lida } from "@/lib/ponte";
import { abordagem, chance, ETAPAS, ganchoDe, juntarLeads, linkZap, type Etapa, type Lead, type LeadNovo } from "@/lib/leads";
import { MODOS, varrerExtensao, type Modo, type Prospeccao, type Prospecto } from "@/lib/prospectar";
import { Menu } from "@/componentes/menu";
import { SiteDe, usarSites } from "@/componentes/empresas";
import { BotaoPrevia } from "@/componentes/previa";
import { Entrada, usarQuadro } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
const COLS = (Object.keys(ETAPAS) as Etapa[]).filter((e) => e !== "nao");
const hoje = () => new Date().toLocaleDateString("sv-SE");
const br = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

const LIGAR = "Sem a extensão, a busca precisa ser ligada uma vez.";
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
  const { sites, lerSites } = usarSites();
  const janela = useRef<HTMLDialogElement>(null);
  const [etapa, setEtapa] = useState("");
  const [cidade, setCidade] = useState(""), [ramo, setRamo] = useState(""), [modo, setModo] = useState<Modo>("site"), [resumo, setResumo] = useState("");
  const atual = useRef(quadro); atual.current = quadro;
  /** Busca por cidade e nicho. Usa a extensão quando ela existe; sem ela (no celular), a API do Google. */
  async function prospectar() {
    setAviso(""); setResumo(""); setNovos(null); setFora(new Set()); setEtapa("Procurando clientes no Google…");
    try {
      const ids = leads.map((l) => l.id);
      const r = temExtensao() ? await varrerExtensao(ramo.trim(), cidade.trim(), modo, new Set(ids), (t) => pedir<Lida[]>("buscar", { termo: t }), (n) => setEtapa(`Procurando clientes no Google… ${n} empresas vistas.`))
        : await api<Prospeccao>("/api/prospectar", { cidade, nicho: ramo, modo, jaTem: ids }).catch((x: Error) => { throw new Error(/chave|faturamento/i.test(x.message) ? LIGAR : x.message); });
      if (!r.lista.length) return setAviso(`Olhei ${r.vistos} empresas e nenhuma nova entrou nesta busca. Tente outro nicho, uma cidade vizinha ou o outro tipo de busca.`);
      setNicho(`${ramo.trim()} ${cidade.trim()}`.slice(0, 100)); setNovos(r.lista); if (!r.demo && r.modo === "gmn") lerSites(r.lista);
      setResumo(`${r.demo ? "Demonstração, sem dados reais. " : ""}${MODOS[r.modo]}. Olhei ${r.vistos} empresas${r.modo === "gmn" ? `; a do meio tem ${r.mediana} avaliações` : ""}.${r.lista.length < 20 ? " Não havia 20 que se encaixassem." : ""}`);
    } catch (x) { setAviso((x as Error).message); } finally { setEtapa(""); }
  }
  async function buscar(q: string) {
    setResumo(""); setAviso(""); if (!temExtensao()) return setAviso("A busca de empresas usa a extensão nova. Instale ou atualize na aba Extensão, no computador.");
    setEtapa("Buscando empresas no Google Maps…"); setNovos(null); setFora(new Set());
    try {
      const l = await pedir<Lida[]>("buscar", { termo: q });
      if (!l.length) setAviso("O Google não mostrou empresas para essa busca.");
      else { setNicho(q); setNovos(l.map((e): LeadNovo => ({ id: e.id, nome: e.nome, nicho: "", url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.nome)}&query_place_id=${e.id}`, tel: e.telefone, nota: e.nota, avaliacoes: e.avaliacoes, site: Boolean(e.site), endereco: e.endereco, categoria: e.categorias[0] ?? "" })).sort((x, y) => chance(y).pontos - chance(x).pontos)); }
    } catch (x) { setAviso((x as Error).message); } finally { setEtapa(""); }
  }
  /** Lê o perfil completo de cada empresa e guarda nota, problemas e a frase de abordagem. */
  async function lerTodas(alvo: Lead[]) {
    setAviso(""); if (!temExtensao()) return setAviso("A leitura usa a extensão nova. Instale ou atualize na aba Extensão, no computador.");
    const prontos = new Map<string, Partial<Lead>>(), filas: Promise<void>[] = []; let falhou = 0;
    const guardar = () => mudar({ ...atual.current, leads: (atual.current.leads ?? []).map((l) => (prontos.has(l.id) ? { ...l, ...prontos.get(l.id) } : l)) });
    try {
      await pedir("lote", { ids: alvo.map((l) => l.id) }, (e) => setEtapa(`Lendo ${e}…`), (x) => {
        const { id, empresa } = x as { id: string; empresa: Lida | null }; if (!empresa) { falhou++; return; }
        filas.push(api<Resultado>("/api/analisar", { externo: { v: 2, empresa, recentes: null, redes: null, concorrentes: [], consulta: null } }).then((r) => {
          const p = prioridades(r.itens); prontos.set(id, { score: notaGeral(r.itens), falhas: p.slice(0, 6).map((i) => i.cliente.titulo.slice(0, 200)), gancho: ganchoDe(r.itens), lido: hoje(), tel: empresa.telefone || (atual.current.leads ?? []).find((l) => l.id === id)?.tel || "", nota: r.perfil.nota, avaliacoes: r.perfil.avaliacoes, site: Boolean(r.perfil.site) });
        }).catch(() => { falhou++; }));
      });
      await Promise.all(filas); setAviso(falhou ? `${falhou} ${falhou === 1 ? "empresa não pôde ser lida" : "empresas não puderam ser lidas"}. Tente de novo mais tarde.` : "");
    } catch (x) { await Promise.all(filas); setAviso(`${(x as Error).message} O que já foi lido está guardado.`); }
    if (prontos.size) guardar(); setEtapa("");
  }
  useEffect(() => { const q = new URLSearchParams(location.search).get("buscar"); if (q && estado === "pronto") { history.replaceState(null, "", "/captacao"); buscar(q); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [estado]);
  const lead = leads.find((l) => l.id === aberto);
  useEffect(() => { const j = janela.current; if (lead && j && !j.open) j.showModal(); if (!lead && j?.open) j.close(); }, [lead]);
  if (estado !== "pronto") return <main className="wrap analise"><Menu aba="/captacao" />{estado === "senha" ? <Entrada titulo="Captação" entrar={entrar} msg={msg} /> : <p className="aviso">{msg || "Abrindo a captação…"}</p>}</main>;

  const gravar = (l: Lead[]) => mudar({ ...quadro, leads: l });
  const trocar = (id: string, p: Partial<Lead>) => gravar(leads.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const nichos = [...new Set(leads.map((l) => l.nicho).filter(Boolean))].sort(), D = hoje();
  const vis = leads.filter((l) => !filtro || l.nicho === filtro), atrasados = vis.filter((l) => l.prox && l.prox <= D && !["cliente", "nao"].includes(l.etapa)).length;
  // quem tem retorno marcado vem primeiro; depois, quem mais precisa de ajuda
  const ordem = (a: Lead, b: Lead) => (a.prox || "9") .localeCompare(b.prox || "9") || (a.score ?? 101) - (b.score ?? 101) || chance(b).pontos - chance(a).pontos;
  const semLer = vis.filter((l) => !l.lido && !["cliente", "nao"].includes(l.etapa));
  const analisar = (l: Lead) => `/?id=${encodeURIComponent(l.id)}&termo=${encodeURIComponent(l.nicho)}`;
  const jaTem = new Set(leads.map((l) => l.id)), marcados = novos?.filter((n) => !fora.has(n.id)) ?? [];
  const cols: Etapa[] = perdidos ? [...COLS, "nao"] : COLS;
  return <main className="wrap quadro"><Menu aba="/captacao" />
    {(msg || aviso) && <p className="aviso erro" role="alert">{msg || aviso}{aviso === LIGAR && <> <a href="/celular">Ligar agora</a></>}</p>}
    <form className="prospectar" onSubmit={(e) => { e.preventDefault(); prospectar(); }}>
      <fieldset><legend>O que procurar</legend>{(Object.keys(MODOS) as Modo[]).map((m) => <label key={m}><input type="radio" name="modo" checked={modo === m} onChange={() => setModo(m)} /><span>{MODOS[m]}</span></label>)}</fieldset>
      <div><label htmlFor="ra">Nicho</label><input id="ra" value={ramo} maxLength={80} required onChange={(e) => setRamo(e.target.value)} placeholder="ex: dentista" /></div>
      <div><label htmlFor="ci">Cidade</label><input id="ci" value={cidade} maxLength={80} required onChange={(e) => setCidade(e.target.value)} placeholder="ex: Barra Velha, SC" /></div>
      <button disabled={!!etapa}>Buscar 20 clientes</button></form>
    {semLer.length > 0 && !novos && <p><button type="button" className="btn ghost" disabled={!!etapa} onClick={() => lerTodas(semLer.slice(0, 40))}>Ler {Math.min(40, semLer.length)} {semLer.length === 1 ? "perfil" : "perfis"} por completo</button></p>}
    {etapa && <p className="aviso" aria-live="polite">{etapa}{etapa.startsWith("Procurando") && !temExtensao() ? "" : " Deixe esta aba aberta. As abas do Google fecham sozinhas."}</p>}
    {novos && <section className="importar"><h2>{novos.length} {novos.length === 1 ? "empresa encontrada" : "empresas encontradas"}</h2>{resumo && <p>{resumo}</p>}
      <div><label htmlFor="ni">Nicho</label><input id="ni" value={nicho} maxLength={100} onChange={(e) => setNicho(e.target.value)} placeholder="ex: clínica de estética Barra Velha" /></div>
      <ul>{novos.map((n) => <li key={n.id}><label><input type="checkbox" checked={!fora.has(n.id)} onChange={() => setFora((s) => { const x = new Set(s); if (!x.delete(n.id)) x.add(n.id); return x; })} /><span>{n.nome}<small>{[`${n.nota === null ? "sem nota" : `nota ${num(n.nota)}`}, ${n.avaliacoes} avaliações`, n.tel, ...(n.falhas ? [] : chance(n).motivos.filter((m) => m === "sem site")), jaTem.has(n.id) ? "já está no funil" : ""].filter(Boolean).join(", ")}</small>{n.falhas && <small className="motivo">{n.falhas.join(". ")}</small>}{sites[n.id] && <SiteDe s={sites[n.id]} />}{(n as Prospecto).endereco && <small>{(n as Prospecto).endereco}</small>}</span></label><div className="fazer-rel"><a className="btn" href={`/?id=${encodeURIComponent(n.id)}&termo=${encodeURIComponent(nicho.trim())}`} target="_blank">Fazer relatório</a><BotaoPrevia className="btn ghost" de={{ ...n, nicho }} />{n.url && <a href={n.url} target="_blank" rel="noreferrer">Ver no Maps</a>}</div></li>)}</ul>
      <div className="acoes"><button type="button" disabled={!marcados.length} onClick={() => { gravar(juntarLeads(leads, marcados.map((n) => { const { link: _, endereco, categoria, ...l } = n as Prospecto; return { ...l, nicho: nicho.trim(), ...(endereco ? { endereco: endereco.slice(0, 300) } : {}), ...(categoria ? { categoria: categoria.slice(0, 100) } : {}) }; }), D)); setNovos(null); history.replaceState(null, "", "/captacao"); }}>Guardar {marcados.length}</button><button type="button" className="btn ghost" onClick={() => { setNovos(null); history.replaceState(null, "", "/captacao"); }}>Descartar</button></div></section>}
    {!leads.length ? !novos && <div className="vazio"><h1>Seu funil está vazio</h1><p>Escolha o que procurar, o nicho e a cidade aqui em cima. Cada empresa chega com os problemas encontrados e a mensagem de abordagem. Com a extensão, dá para ler o perfil inteiro e ter a nota.</p><a className="btn ghost" href="/extensao">Instalar a extensão</a></div> : <>
      <div className="filtros"><div><label htmlFor="f">Nicho</label><select id="f" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="">Todos</option>{nichos.map((n) => <option key={n}>{n}</option>)}</select></div>
        <button type="button" className="btn ghost" aria-pressed={perdidos} onClick={() => setPerdidos(!perdidos)}>{perdidos ? "Esconder" : "Mostrar"} quem não quis</button><span className="salvo" aria-live="polite">{salvo === "salvando" ? "Salvando…" : salvo === "salvo" ? "Salvo" : ""}</span></div>
      <div className="placar">{atrasados > 0 && <div><b className="hoje">{atrasados}</b><span>para retornar hoje</span></div>}{cols.map((k) => <div key={k}><b>{vis.filter((l) => l.etapa === k).length}</b><span>{ETAPAS[k].toLowerCase()}</span></div>)}</div>
      <div className="colunas funil" style={perdidos ? { gridTemplateColumns: "repeat(6, minmax(230px, 1fr))" } : undefined}>{cols.map((k) => { const l = vis.filter((x) => x.etapa === k).sort(ordem); return <section key={k} className="coluna" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (leads.some((x) => x.id === id)) trocar(id, { etapa: k }); }}><h2>{ETAPAS[k]} <span>{l.length}</span></h2>
        {l.map((x) => <button type="button" key={x.id} className="cartao" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)} onClick={() => { setApagar(false); setAberto(x.id); }}><b>{x.nome}</b>{x.score !== undefined && <span className={`score ${x.score < 50 ? "baixo" : x.score < 75 ? "medio" : "alto"}`}>{x.score} de 100</span>}<small>{x.nota === null ? "Sem nota" : `Nota ${num(x.nota)}`}, {x.avaliacoes} avaliações{x.site === false && ", sem site"}</small>{x.prox && <small className={x.prox <= D ? "hoje" : ""}>Retornar em {br(x.prox)}</small>}{x.obs && <small className="anot">{x.obs}</small>}</button>)}</section>; })}</div></>}
    <dialog ref={janela} onClose={() => setAberto(null)} onClick={(e) => { if (e.target === janela.current) setAberto(null); }} aria-labelledby="tl">{lead && <div className="dentro"><small>{lead.nicho || "Sem nicho"}</small><h2 id="tl">{lead.nome}</h2>
      <div className="mover" role="group" aria-label="Etapa">{(Object.keys(ETAPAS) as Etapa[]).map((k) => <button type="button" key={k} aria-pressed={lead.etapa === k} onClick={() => trocar(lead.id, { etapa: k })}>{ETAPAS[k]}</button>)}</div>
      {lead.falhas?.length ? <><h3>Problemas encontrados{lead.score !== undefined && `, nota ${lead.score} de 100`}</h3><ul className="falhas">{lead.falhas.map((f) => <li key={f}>{f}</li>)}</ul></> : chance(lead).motivos.length > 0 && <p className="dica" style={{ marginTop: 16 }}>Por onde puxar conversa: {chance(lead).motivos.join(", ")}.</p>}
      <div className="acoes"><a className="btn" href={linkZap(lead.tel, abordagem(lead.nome, lead.gancho))} target="_blank" rel="noreferrer">Abordar no WhatsApp</a><BotaoPrevia className="btn ghost" de={lead} /><a className="btn ghost" href={analisar(lead)}>Analisar</a><a className="btn ghost" href={`/proposta?id=${encodeURIComponent(lead.id)}`} target="_blank">Proposta</a>{lead.url && <a className="btn ghost" href={lead.url} target="_blank" rel="noreferrer">Ver no Maps</a>}</div>
      <label htmlFor="te">WhatsApp ou telefone</label><input id="te" type="tel" value={lead.tel} maxLength={40} onChange={(e) => trocar(lead.id, { tel: e.target.value })} placeholder="Não apareceu no perfil" />
      <label htmlFor="pr">Retornar em</label><input id="pr" type="date" value={lead.prox} onChange={(e) => trocar(lead.id, { prox: e.target.value })} />
      <label htmlFor="ob">Anotações</label><textarea id="ob" value={lead.obs} maxLength={4000} onChange={(e) => trocar(lead.id, { obs: e.target.value })} />
      <div className="fecha"><button type="button" className="btn ghost" onClick={() => { if (!apagar) return setApagar(true); gravar(leads.filter((l) => l.id !== lead.id)); setAberto(null); }}>{apagar ? "Confirmar: apagar" : "Apagar"}</button><button type="button" onClick={() => setAberto(null)}>Fechar</button></div></div>}</dialog>
  </main>;
}
