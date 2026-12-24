"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Candidato, Item, Resultado, Status } from "@/lib/analise";
import { api, ErroApi, lerQuadro, salvarQuadro, type Guardado } from "@/lib/api";
import { total, type Demanda } from "@/lib/demanda";
import type { Grade } from "@/lib/grade";
import { abrirPacote, codificar, montarDados } from "@/lib/link";
import { juntarLeads, linkZap } from "@/lib/leads";
import { juntar, marcasSalvas, type Empresa } from "@/lib/quadro";
import { dataBr } from "@/componentes/antesdepois";
import { GradeVista, Legenda } from "@/componentes/grade";
import { Menu } from "@/componentes/menu";
import { RelatorioCliente } from "@/componentes/cliente";
import { RelatorioTrabalho } from "@/componentes/trabalho";
import "@/componentes/analise.css";

type Marca = { nome: string; contato: string; logo: string };
const PADRAO: Marca = { nome: "Braza Labz", contato: "", logo: "" };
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
  const [grade, setGrade] = useState<Grade | null>(null);
  const [termo, setTermo] = useState("");
  const [espaco, setEspaco] = useState(1);
  const [medindo, setMedindo] = useState(false);
  const [salva, setSalva] = useState<Empresa | null>(null); // a mesma empresa no quadro, se houver
  const [levado, setLevado] = useState("");
  const externo = useRef<{ perfil: { id: string } } | null>(null); // dados vindos da extensão
  const [demandas, setDemandas] = useState<Demanda[]>([]);
  const [dem, setDem] = useState("");
  const [captado, setCaptado] = useState("");
  const topo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { const m = localStorage.getItem("marca"); if (m) setMarca({ ...PADRAO, ...JSON.parse(m) }); } catch { /* sem armazenamento */ }
    const id = new URLSearchParams(location.search).get("id");
    const m = /^#x=([\w-]+)$/.exec(location.hash);
    if (m) abrirPacote(m[1]).then((x) => { externo.current = x as { perfil: { id: string } }; analisar(externo.current.perfil.id); }).catch(() => setErro("Os dados da extensão chegaram incompletos. Abra a empresa no Maps e tente de novo."));
    else if (id) analisar(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function salvarMarca(m: Marca) { setMarca(m); try { localStorage.setItem("marca", JSON.stringify(m)); } catch { /* sem armazenamento */ } }

  async function procurar(e: React.FormEvent) {
    e.preventDefault(); setErro(""); setFase("buscando"); setRes(null); setLista(null);
    try {
      const r = await api<{ empresas: Candidato[] }>("/api/empresas", { busca });
      if (r.empresas.length === 1) await analisar(r.empresas[0].id); else setLista(r.empresas);
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); }
  }
  async function analisar(id: string, siteManual?: string) {
    setErro(""); setAviso(""); setFase("analisando");
    try {
      // sem estar liberado no quadro, a análise segue igual, só sem histórico
      const doQuadro = lerQuadro().then((g) => { setDemandas(g.quadro.demandas ?? []); return g.quadro.empresas.find((e) => e.id === id) ?? null; }).catch(() => null);
      const emp = await doQuadro;
      const r = await api<Resultado>("/api/analisar", { id, externo: externo.current?.perfil.id === id ? externo.current : undefined, site: siteManual ?? (emp?.site || undefined) });
      // mantém o que já foi marcado à mão quando é a mesma empresa
      const antes = res?.perfil.id === r.perfil.id ? new Map(itens.filter((i) => i.manual).map((i) => [i.id, i.status])) : emp ? marcasSalvas(emp) : new Map<string, Status>();
      setItens(r.itens.map((i) => (i.manual && antes.has(i.id) ? { ...i, status: antes.get(i.id)! } : i)));
      if (res?.perfil.id !== r.perfil.id) { setGrade(null); const g = emp?.agora.grade; setTermo(g?.termo ?? r.perfil.categoria.toLowerCase()); setEspaco(g?.espaco ?? 1); }
      setSalva(emp); setLevado(""); setCaptado(""); setRes(r); setLista(null); setSite("");
      setTimeout(() => topo.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (x) { setErro((x as Error).message); } finally { setFase(""); }
  }
  const marcar = (id: string, s: Status) => setItens((l) => l.map((i) => (i.id === id ? { ...i, status: i.status === s ? "conferir" : s } : i)));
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
  async function medir(e: React.FormEvent) {
    e.preventDefault(); setMedindo(true); setErro("");
    try { setGrade(await api<Grade>("/api/posicao", { id: res!.perfil.id, termo, lat: res!.perfil.lat, lng: res!.perfil.lng, espaco })); }
    catch (x) { setErro((x as Error).message); } finally { setMedindo(false); }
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
  const faltaConferir = itens.filter((i) => i.manual && i.status === "conferir").length;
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

  return (
    <main className="wrap analise">
      <Menu aba="/" />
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
          {res.perfil.lat !== null && <form className="linha" onSubmit={medir}>
            <div className="cresce"><label htmlFor="t">Posição na cidade: o que o cliente pesquisa</label><input id="t" value={termo} maxLength={100} onChange={(e) => setTermo(e.target.value)} placeholder="ex: clínica de estética" required /></div>
            <div className="curto"><label htmlFor="e">Um ponto a cada</label><select id="e" value={espaco} onChange={(e) => setEspaco(Number(e.target.value))}><option value={0.5}>500 metros</option><option value={1}>1 km</option><option value={2}>2 km</option><option value={3}>3 km</option></select></div>
            <button className="btn ghost" disabled={medindo}>{medindo ? "Medindo 25 pontos…" : "Ver posições"}</button>
          </form>}
          {modo === "trabalho" && <div className="linha envio"><button type="button" onClick={levar} disabled={levado === "Salvando…"}>{salva ? "Atualizar no meu quadro" : "Levar para o meu quadro"}</button><button type="button" className="btn ghost" onClick={captar} disabled={captado === "Salvando…"}>Guardar em Captação</button>
            <p className="dica" aria-live="polite">{captado === "ok" ? <>Guardada. <a href="/captacao">Abrir a captação</a>. </> : captado === "senha" ? <><a href="/captacao" target="_blank">Entre na captação</a> uma vez neste aparelho e tente de novo. </> : captado && `${captado} `}{levado === "ok" ? <>Pronto. <a href={`/quadro?id=${encodeURIComponent(res.perfil.id)}`}>Abrir o quadro</a></> : levado === "senha" ? <><a href="/quadro" target="_blank">Entre no quadro</a> uma vez neste aparelho e tente de novo.</> : levado || (salva ? `No quadro desde ${dataBr(salva.antes.data)}.` : "Cada problema vira um cartão com o passo a passo.")}</p></div>}
          {modo === "cliente" && <>
            {faltaConferir > 0 && <p className="aviso">Antes de enviar: {faltaConferir === 1 ? "falta 1 item" : `faltam ${faltaConferir} itens`} para conferir no perfil. Marque em Para trabalhar. Sem isso, eles ficam de fora do relatório.</p>}
            <div className="linha envio">
              <button type="button" onClick={whats}>Enviar pelo WhatsApp</button>
              <button type="button" className="btn ghost" onClick={copiar}>Copiar link</button>
              <button type="button" className="btn ghost" onClick={abrir}>Abrir relatório</button>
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
        {modo === "cliente" ? <RelatorioCliente d={dados!} logo={marca.logo} /> : <RelatorioTrabalho res={res} itens={itens} marcar={marcar} grade={grade && <section><h2>Posição em pontos da cidade</h2><p className="apoio">Busca: "{grade.termo}". Medição aproximada.</p><GradeVista g={grade} /><Legenda /></section>} />}
      </div>}
    </main>
  );
}
