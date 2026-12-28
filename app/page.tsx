"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { mediana, type Candidato, type Item, type Resultado } from "@/lib/analise";
import { api, ErroApi, lerQuadro, salvarQuadro, type Guardado } from "@/lib/api";
import { total, type Demanda } from "@/lib/demanda";
import type { Grade } from "@/lib/grade";
import { codificar, montarDados } from "@/lib/link";
import { juntarLeads, linkZap } from "@/lib/leads";
import { extensaoVelha, pedir, temExtensao, type Lida } from "@/lib/ponte";
import { aproveitar, pontos, poucoDisputada, termoDeBusca } from "@/lib/grade";
import { pontosNaAgua } from "@/lib/mapa";
import { outrasBuscas, termoDoCliente } from "@/lib/termos";
import { bairros, buscaNoBairro, candidatosDoRamo, cidadePrincipal, daBusca, daExtensao, ehNicho, montarBusca } from "@/lib/prospectar";
import { juntar, type Empresa } from "@/lib/quadro";
import { dataBr } from "@/componentes/antesdepois";
import { ListaEmpresas, usarSites } from "@/componentes/empresas";
import { GradeVista, Legenda, Regioes } from "@/componentes/grade";
import { Menu } from "@/componentes/menu";
import { BotaoPrevia } from "@/componentes/previa";
import { RelatorioCliente } from "@/componentes/cliente";
import { RelatorioTrabalho } from "@/componentes/trabalho";
import "@/componentes/analise.css";

type Marca = { nome: string; contato: string; logo: string };
/** Últimas medições feitas neste aparelho, por empresa. */
const lerMedidas = (): Record<string, Grade> => { try { return JSON.parse(localStorage.getItem("posicoes") ?? "{}") ?? {}; } catch { return {}; } };
function guardarMedida(id: string, g: Grade) {
  const { [id]: _, ...resto } = lerMedidas();
  try { localStorage.setItem("posicoes", JSON.stringify(Object.fromEntries([...Object.entries(resto).slice(-59), [id, g]]))); } catch { /* sem armazenamento */ }
}
const QUANTAS = [10, 15, 20];
type Mais = { busca: string; nicho: string; ramo: string; primeira: Candidato[]; cidade: string; cheia: boolean; feitos: string[]; resto: Candidato[]; aviso: string };
const PADRAO: Marca = { nome: "Braza Labz", contato: "", logo: "" };
export default function Analise() {
  const [busca, setBusca] = useState("");
  const [lista, setLista] = useState<Candidato[] | null>(null);
  const [onde, setOnde] = useState(""), [quantas, setQuantas] = useState(20);
  const [mais, setMais] = useState<Mais>({ busca: "", nicho: "", ramo: "", primeira: [], cidade: "", cheia: false, feitos: [], resto: [], aviso: "" });
  const { sites, lerSites } = usarSites();
  const [res, setRes] = useState<Resultado | null>(null);
  const [itens, setItens] = useState<Item[]>([]);
  const [modo, setModo] = useState<"trabalho" | "cliente">("trabalho");
  const [fase, setFase] = useState<"" | "buscando" | "analisando">("");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [site, setSite] = useState("");
  const [marca, setMarca] = useState<Marca>(PADRAO);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [termo, setTermo] = useState("");
  const [espaco, setEspaco] = useState(1);
  const [medindo, setMedindo] = useState(false);
  const [ponto, setPonto] = useState(""), [erroPos, setErroPos] = useState("");
  const medicao = useRef(0), naTela = useRef(""); // a medição que vale e a empresa aberta: resultado atrasado de outra empresa não entra
  const [salva, setSalva] = useState<Empresa | null>(null); // a mesma empresa no quadro, se houver
  const [levado, setLevado] = useState("");
  const externo = useRef<{ empresa: { id: string } } | null>(null); // última leitura da extensão
  const [etapa, setEtapa] = useState("");
  const [ext, setExt] = useState<"sim" | "velha" | "nao" | "celular" | "">("");
  const [demandas, setDemandas] = useState<Demanda[]>([]);
  const [dem, setDem] = useState("");
  const [captado, setCaptado] = useState("");
  const rolagem = useRef(0); // onde a lista estava, para voltar ao mesmo lugar
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { const m = localStorage.getItem("marca"); if (m) setMarca({ ...PADRAO, ...JSON.parse(m) }); } catch { /* sem armazenamento */ }
    setExt(temExtensao() ? "sim" : extensaoVelha() ? "velha" : "nao");
    if (!temExtensao()) api<{ ligado: boolean }>("/api/conexao").then((x) => { if (x.ligado) setExt("celular"); }).catch(() => {}); // sem senha ou sem conexão: segue o aviso
    const q = new URLSearchParams(location.search), id = q.get("id"), b = q.get("busca");
    if (id && /^[\w-]{3,300}$/.test(id)) analisar(id, undefined, q.get("termo") ?? ""); else if (b) { const m = /^(\S.*?) em (\S.*)$/i.exec(b.trim()), [o, c] = m && !/^https?:/i.test(b) ? [m[1], m[2].slice(0, 80)] : [b, ""]; setBusca(o); setOnde(c); achar(o, c); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function salvarMarca(m: Marca) { setMarca(m); try { localStorage.setItem("marca", JSON.stringify(m)); } catch { /* sem armazenamento */ } }

  async function listar(q: string): Promise<Candidato[]> {
    if (!temExtensao() || /^https?:/i.test(q.trim())) return (await api<{ empresas: Candidato[] }>("/api/empresas", { busca: q })).empresas;
    return (await pedir<Lida[]>("buscar", { termo: q })).filter((e) => !e.fechado).map((e): Candidato => ({ id: e.id, nome: e.nome, endereco: e.endereco, categoria: e.categorias[0] ?? "", achado: daExtensao(e) }));
  }
  const bairro = mais.cheia ? bairros([...(lista ?? []), ...mais.resto].flatMap((c) => c.achado ?? []), mais.cidade).find((b) => !mais.feitos.includes(b)) : undefined;
  /** Põe empresas na tela e começa a ler os sites só delas. */
  function mostrar(antes: Candidato[], novas: Candidato[]) { setLista([...antes, ...novas]); lerSites(novas.flatMap((c) => c.achado ?? [])); }
  /** Repete a busca num bairro e devolve só quem é novo e da mesma cidade. */
  async function noBairro(q: string, b: string, cid: string, tem: Candidato[], ramo: string, primeira: Candidato[]) {
    const ja = new Set(tem.map((c) => c.id));
    const l = daBusca((await listar(buscaNoBairro(q, b, cid))).filter((c) => c.achado && !ja.has(c.id)), cid, "");
    return ramo ? candidatosDoRamo(l, ramo, primeira) : l;
  }
  async function buscarMais() {
    if (!lista) return;
    if (mais.resto.length) { const l = mais.resto.slice(0, quantas); mostrar(lista, l); setMais({ ...mais, resto: mais.resto.slice(quantas), aviso: "" }); return; }
    if (!bairro) return;
    setErro(""); setFase("buscando");
    try {
      const l = await noBairro(mais.busca, bairro, mais.cidade, lista, mais.ramo, mais.primeira);
      mostrar(lista, l); setMais({ ...mais, feitos: [...mais.feitos, bairro], aviso: l.length ? `${l.length} ${l.length === 1 ? "empresa nova" : "empresas novas"} em ${bairro}.` : `Nenhuma empresa nova em ${bairro}.` });
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); }
  }
  async function achar(oque: string, onde: string) {
    setErro(""); setFase("buscando"); setRes(null); setLista(null);
    try {
      const q = montarBusca(oque, onde), bruta = await listar(q), cid = onde.trim() || cidadePrincipal(bruta.flatMap((c) => c.achado ?? [])), cheia = bruta.length >= 15; // lista curta já mostrou tudo o que o Google tinha
      const feitos: string[] = [], ramo = onde.trim() && ehNicho(oque, bruta) ? oque : "", certas = onde.trim() ? daBusca(bruta, cid, oque) : bruta, doMesmo = ramo ? candidatosDoRamo(certas, ramo, bruta) : certas;
      const l = doMesmo.length ? [...doMesmo] : certas;
      // com as vizinhas de fora, pode faltar gente: completa por bairro, no máximo 3 listas a mais
      while (cheia && onde.trim() && l.length < quantas && feitos.length < 3) {
        const b = bairros(l.flatMap((c) => c.achado ?? []), cid).find((x) => !feitos.includes(x)); if (!b) break; feitos.push(b);
        try { l.push(...(await noBairro(q, b, cid, l, ramo, bruta))); } catch { break; } // o que já foi achado continua valendo
      }
      if (l.length === 1 && (!ramo || bruta.length === 1)) return await analisar(l[0].id);
      mostrar([], l.slice(0, quantas));
      setMais({ busca: q, nicho: onde.trim() ? ramo : / em /i.test(q) && ehNicho(q, l) ? q : "", ramo, primeira: bruta.slice(0, 20), cidade: cid, cheia, feitos, resto: l.slice(quantas), aviso: onde.trim() && l.length && l.length < quantas ? `O Google mostrou só ${l.length} em ${onde.trim()}.` : "" });
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); }
  }
  async function analisar(id: string, siteManual?: string, nicho = "") {
    setErro(""); setAviso(""); setFase("analisando");
    try {
      // sem estar liberado no quadro, a análise segue igual, só sem histórico
      const doQuadro = lerQuadro().then((g) => { setDemandas(g.quadro.demandas ?? []); return g.quadro.empresas.find((e) => e.id === id) ?? null; }).catch(() => null);
      const emp = await doQuadro;
      if (temExtensao() && !(siteManual && externo.current?.empresa.id === id)) { setEtapa("Abrindo o perfil…"); externo.current = await pedir("analisar", { id }, setEtapa); setEtapa("Analisando o site…"); }
      const r = await api<Resultado>("/api/analisar", { id, externo: externo.current?.empresa.id === id ? externo.current : undefined, site: siteManual ?? (emp?.site || undefined) });
      setItens(r.itens);
      if (naTela.current !== r.perfil.id) {
        naTela.current = r.perfil.id; medicao.current++; setMedindo(false); setErroPos("");
        const g = emp?.agora.grade, cat = r.perfil.categoria.toLowerCase(), pedida = termoDeBusca(nicho.slice(0, 200), r.perfil.cidade);
        const t = g && g.termo !== cat ? g.termo : pedida && pedida !== cat ? pedida : termoDoCliente(cat), km = g?.espaco ?? 1;
        const pronta = r.demo ? null : aproveitar([g, lerMedidas()[r.perfil.id]], t, km);
        setTermo(t); setEspaco(km); setGrade(pronta);
        // sozinho só com a extensão: no celular o mapa gasta até 75 consultas do Serper, então o Ricardo preferiu pedir no botão
        if (!pronta && t && r.perfil.lat !== null && (temExtensao() || r.demo)) medir(r, t, km);
      }
      setSalva(emp); setLevado(""); setCaptado(""); setRes(r); setSite("");
      setTimeout(() => topo.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); setEtapa(""); }
  }
  function logo(f?: File) {
    if (!f) return;
    if (f.size > 1e6) return setErro("A logo precisa ter até 1 MB.");
    const r = new FileReader(); r.onload = () => salvarMarca({ ...marca, logo: String(r.result) }); r.readAsDataURL(f);
  }
  const dados = useMemo(() => {
    if (!res) return null;
    const escolhida = demandas.find((x) => x.id === dem), d = montarDados(res, itens, marca, grade, null, escolhida);
    return salva && salva.antes.data !== d.data ? montarDados(res, itens, marca, grade ?? salva.agora.grade, salva.antes, escolhida) : d;
  }, [res, itens, marca, grade, salva, demandas, dem]);
  async function medir(r: Resultado, busca: string, km: number) {
    const vez = ++medicao.current, vale = () => vez === medicao.current, t = busca.trim();
    setMedindo(true); setErroPos(""); setPonto("");
    try {
      const { id, lat, lng } = r.perfil;
      const pts = pontos(lat!, lng!, km), agua = (await pontosNaAgua(pts).catch(() => [])).filter((i) => i !== 12), terra = pts.flatMap((_, i) => (agua.includes(i) ? [] : [i])); // a empresa sempre conta
      const extra = { lat: lat!, lng: lng!, ...(agua.length ? { agua } : {}) };
      let g: Grade;
      if (temExtensao()) {
        const lidas = await pedir<number[] | { pos: number[]; vistas: number[] }>("posicoes", { id, termo: t, detalhe: true, pontos: terra.map((i) => pts[i]) }, (x) => { if (vale()) setPonto(x); }), pos: number[] = Array(pts.length).fill(0), l = Array.isArray(lidas) ? lidas : lidas.pos; // a extensão 2.0 devolve só as posições
        terra.forEach((i, k) => { pos[i] = l[k]; });
        g = { termo: t, espaco: km, data: new Date().toLocaleDateString("sv-SE"), pos, ...(Array.isArray(lidas) ? {} : { vistas: mediana(lidas.vistas)! }), ...extra };
      } else g = { ...(await api<Grade>("/api/posicao", { id, termo: t, lat, lng, espaco: km, pular: agua })), ...extra };
      if (!r.demo) guardarMedida(id, g);
      if (vale()) setGrade(g);
    } catch (x) { if (vale()) setErroPos((x as Error).message); } finally { if (vale()) { setMedindo(false); setPonto(""); } }
  }
  async function captar() {
    setCaptado("Salvando…");
    try {
      const g = await lerQuadro(), p = res!.perfil;
      const leads = juntarLeads(g.quadro.leads ?? [], [{ id: p.id, nome: p.nome, nicho: p.categoria, url: p.mapsUrl ?? "", tel: p.telefone ?? "", nota: p.nota, avaliacoes: p.avaliacoes, site: Boolean(p.site) }], new Date().toISOString().slice(0, 10));
      await salvarQuadro({ versao: g.versao, quadro: { ...g.quadro, leads } }); setCaptado("ok");
    } catch (x) { setCaptado(x instanceof ErroApi && x.status === 401 ? "senha" : (x as Error).message); }
  }
  async function levar() {
    setLevado("Salvando…");
    try {
      for (let t = 0; ; t++) {
        const g: Guardado = await lerQuadro(), id = res!.perfil.id, velha = g.quadro.empresas.find((x) => x.id === id);
        const foto = montarDados(res!, itens, marca, grade), nova = juntar(velha, id, res!.siteAnalisado, foto, itens, { tel: res!.perfil.telefone ?? "", endereco: res!.perfil.endereco });
        try { await salvarQuadro({ versao: g.versao, quadro: { ...g.quadro, empresas: velha ? g.quadro.empresas.map((x) => (x.id === id ? nova : x)) : [...g.quadro.empresas, nova] } }); setSalva(nova); setLevado("ok"); return; }
        catch (x) { if (!(x instanceof ErroApi && x.status === 409) || t > 1) throw x; }
      }
    } catch (x) { setLevado(x instanceof ErroApi && x.status === 401 ? "senha" : (x as Error).message); }
  }
  async function link() { return `${location.origin}/relatorio#${await codificar(dados!)}`; }
  async function copiar() {
    try { await navigator.clipboard.writeText(await link()); setAviso("Link copiado. É só colar na conversa com o cliente."); }
    catch { setAviso("O navegador não deixou copiar. Use o botão Abrir relatório e copie o endereço."); }
  }
  async function whats() {
    const janela = window.open("", "_blank");
    const txt = `Olá! Preparei uma análise de como a ${res!.perfil.nome} aparece no Google, com sugestões do que melhorar. Dá uma olhada: ${await link()}`;
    const u = linkZap(res!.perfil.telefone ?? "", txt);
    if (janela) { janela.opener = null; janela.location.href = u; } else location.href = u;
  }
  async function abrir() { const j = window.open("", "_blank"); const u = await link(); if (j) { j.opener = null; j.location.href = u; } else location.href = u; }
  function pdf() {
    const t = document.title;
    document.title = `${modo === "cliente" ? "Análise" : "Plano de trabalho"} ${res!.perfil.nome}`.replace(/[^\p{L}\d ._-]/gu, "");
    window.print(); document.title = t;
  }

  const ehLink = /^https?:/i.test(busca.trim()); // link do Maps já traz o lugar
  return (
    <main className="wrap analise">
      <Menu aba="/" />
      <form className="busca nao-imprime" onSubmit={(e) => { e.preventDefault(); achar(busca, ehLink ? "" : onde); }}>
        <div><label htmlFor="b">Nome ou nicho</label>
          <input id="b" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="ex: corretor de imóveis" required /></div>
        <div><label htmlFor="ci">Cidade</label><input id="ci" value={onde} maxLength={80} onChange={(e) => setOnde(e.target.value)} placeholder="ex: Barra Velha, SC" required={!ehLink} /></div>
        <div><label htmlFor="qt">Quantas</label><select id="qt" value={quantas} onChange={(e) => setQuantas(Number(e.target.value))}>{QUANTAS.map((n) => <option key={n} value={n}>{n} empresas</option>)}</select></div>
        <button disabled={!!fase}>{fase === "buscando" ? "Buscando…" : fase === "analisando" ? "Analisando…" : "Buscar"}</button>
      </form>
      <div aria-live="polite" className="nao-imprime">
        {fase === "analisando" && <p className="aviso">{etapa || "Lendo o perfil, o site e os concorrentes…"}{ext === "sim" && " Uma aba do Google abre e fecha sozinha. Não precisa mexer nela."}</p>}
        {(ext === "nao" || ext === "velha") && !res && <p className="aviso">{ext === "velha" ? "Sua extensão é a versão antiga, que não lê tudo." : "Neste navegador a leitura é parcial."} <a href="/extensao">{ext === "velha" ? "Atualize a extensão" : "Instale a extensão"}</a> para ler o perfil inteiro sozinho. No celular, <a href="/celular">ligue aqui</a>.</p>}
        {ext === "celular" && res?.leitura?.parcial && <p className="aviso">Relatório do celular: traz nota, avaliações, respostas, site e concorrentes. Descrição, serviços, fotos e postagens saem no computador, com a extensão.</p>}
        {erro && <p className="aviso erro">{erro}</p>}
        {lista && !res && !lista.length && <p className="aviso">Não achei essa empresa. Confira o nome ou o nicho e a cidade.</p>}
      </div>
      {!!lista?.length && <div hidden={!!res}><ListaEmpresas lista={lista} sites={sites} ocupado={!!fase} abrir={(id) => { rolagem.current = scrollY; analisar(id, undefined, mais.nicho); }} mais={mais.resto.length ? `Mostrar mais ${Math.min(quantas, mais.resto.length)}` : bairro && `Buscar mais em ${bairro}`} buscarMais={buscarMais} aviso={mais.aviso} /></div>}

      {res && <div ref={topo}>
        {!!lista?.length && <p className="voltar nao-imprime"><button type="button" className="btn ghost" disabled={!!fase} onClick={() => { setRes(null); setErro(""); setTimeout(() => scrollTo(0, rolagem.current), 50); }}>Voltar para as {lista.length} empresas</button></p>}
        {res.demo && <p className="aviso nao-imprime">Modo demonstração: a empresa abaixo é fictícia.</p>}
        <section className="painel nao-imprime">
          <div className="linha">
            <div className="abas" role="group" aria-label="Tipo de relatório">
              <button type="button" aria-pressed={modo === "trabalho"} onClick={() => setModo("trabalho")}>Para trabalhar</button>
              <button type="button" aria-pressed={modo === "cliente"} onClick={() => setModo("cliente")}>Para o cliente</button>
            </div>
            <button type="button" onClick={pdf} disabled={medindo}>Salvar em PDF</button>
            <BotaoPrevia className="btn ghost" de={{ nome: res.perfil.nome, categoria: res.perfil.categoria, cidade: res.perfil.cidade, endereco: res.perfil.endereco, tel: res.perfil.telefone, nota: res.perfil.nota, avaliacoes: res.perfil.avaliacoes, url: res.perfil.mapsUrl, servicos: res.leitura?.servicos.map((s) => s[0]), descricao: res.leitura?.descricao, opinioes: res.leitura?.destaque, quem: marca.nome }} />
          </div>
          {res.perfil.lat !== null && <form className="linha" onSubmit={(e) => { e.preventDefault(); medir(res, termo, espaco); }}>
            <div className="cresce"><label htmlFor="t">Posição na cidade: o que o cliente pesquisa</label><input id="t" value={termo} maxLength={100} onChange={(e) => setTermo(e.target.value)} placeholder="ex: clínica de estética" required /></div>
            <div className="curto"><label htmlFor="e">Um ponto a cada</label><select id="e" value={espaco} onChange={(e) => setEspaco(Number(e.target.value))}><option value={0.5}>500 metros</option><option value={1}>1 km</option><option value={2}>2 km</option><option value={3}>3 km</option></select></div>
            <button className="btn ghost" disabled={medindo}>{medindo ? "Medindo…" : grade ? "Medir de novo" : "Ver posições"}</button>
          </form>}
          <div aria-live="polite">
            {medindo && <p className="aviso">{ponto || "Medindo as posições por região…"} O mapa entra no relatório sozinho, e aí os botões de enviar e salvar são liberados.{ext === "sim" && " As abas do Google fecham sozinhas."}</p>}
            {grade && !medindo && poucoDisputada(grade) && <p className="aviso">{poucoDisputada(grade)}</p>}
            {erroPos && <p className="aviso erro">As posições por região não saíram. {erroPos}</p>}
            {res.perfil.lat === null && <p className="aviso">O Google não informou a localização desta empresa, então não dá para medir as posições por região.</p>}
            {!medindo && !grade && !erroPos && res.perfil.lat !== null && res.leitura?.parcial && <p className="aviso">Falta o mapa das posições por região. Toque em <b>Ver posições</b> para ele entrar no relatório. Gasta até 75 consultas do Serper.</p>}
            {!medindo && !grade && !erroPos && res.perfil.lat !== null && !res.leitura && !res.demo && <p className="dica">As posições por região saem sozinhas com a <a href="/extensao">extensão</a> ou, no celular, em Ver posições, depois de <a href="/celular">ligar aqui</a>.</p>}
          </div>
          {res.perfil.lat !== null && !medindo && !res.demo && <div className="buscas" role="group" aria-label="Outras buscas para medir"><span>Medir outra busca:</span>{outrasBuscas(res.leitura?.categorias.length ? res.leitura.categorias : [res.perfil.categoria], grade?.termo ?? "").map((b) => <button type="button" className="btn ghost" key={b} onClick={() => { setTermo(b); medir(res, b, espaco); }}>{b}</button>)}</div>}
          {modo === "trabalho" && <div className="linha envio"><button type="button" onClick={levar} disabled={medindo || levado === "Salvando…"}>{salva ? "Atualizar no meu quadro" : "Levar para o meu quadro"}</button><button type="button" className="btn ghost" onClick={captar} disabled={captado === "Salvando…"}>Guardar em Captação</button>
            <p className="dica" aria-live="polite">{captado === "ok" ? <>Guardada. <a href="/captacao">Abrir a captação</a>. </> : captado === "senha" ? <><a href="/captacao" target="_blank">Entre na captação</a> uma vez neste aparelho e tente de novo. </> : captado && `${captado} `}{levado === "ok" ? <>Pronto. <a href={`/quadro?id=${encodeURIComponent(res.perfil.id)}`}>Abrir o quadro</a></> : levado === "senha" ? <><a href="/quadro" target="_blank">Entre no quadro</a> uma vez neste aparelho e tente de novo.</> : levado || (salva ? `No quadro desde ${dataBr(salva.antes.data)}.` : "Cada problema vira um cartão com o passo a passo.")}</p></div>}
          {modo === "cliente" && <>
            <div className="linha envio">
              <button type="button" onClick={whats} disabled={medindo}>Enviar pelo WhatsApp</button>
              <button type="button" className="btn ghost" onClick={copiar} disabled={medindo}>Copiar link</button>
              <button type="button" className="btn ghost" onClick={abrir} disabled={medindo}>Abrir relatório</button>
              <a className="btn ghost" target="_blank" href={`/proposta?id=${encodeURIComponent(res.perfil.id)}`}>Fazer proposta</a>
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
            {demandas.length > 0 && <div className="cresce"><label htmlFor="dm">Buscas do nicho no relatório</label><select id="dm" value={dem} onChange={(e) => setDem(e.target.value)}><option value="">Não mostrar</option>{demandas.map((x) => <option key={x.id} value={x.id}>{x.nicho}, {x.cidade} ({total(x).toLocaleString("pt-BR")} por mês)</option>)}</select></div>}
            <label className="btn ghost arquivo">{marca.logo ? "Trocar logo" : "Pôr logo"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => logo(e.target.files?.[0])} /></label>
          </div>}
        </section>
        {modo === "cliente" ? <RelatorioCliente d={dados!} logo={marca.logo} /> : <RelatorioTrabalho res={res} itens={itens} grade={grade && <section><h2>Onde a empresa aparece na cidade</h2><p className="apoio">Medição aproximada, de {dataBr(grade.data)}. Muda conforme a pessoa e o horário.</p><GradeVista g={grade} /><Legenda /><Regioes g={grade} /></section>} />}
      </div>}
    </main>
  );
}
