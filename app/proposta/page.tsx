"use client";
import { useEffect, useMemo, useState } from "react";
import { prioridades } from "@/lib/analise";
import { total } from "@/lib/demanda";
import { linkZap } from "@/lib/leads";
import { codificar, itensDoCliente } from "@/lib/link";
import { CIDADES, porteDe, PORTES, reais, sugerir, type Porte } from "@/lib/precos";
import { ENTREGA_SITE, ENTREGAS, type Proposta } from "@/lib/proposta";
import { DocProposta } from "@/componentes/proposta";
import { Menu } from "@/componentes/menu";
import { Entrada, usarQuadro } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
const dia = (mais = 0) => new Date(Date.now() + mais * 864e5).toLocaleDateString("sv-SE");
const AVISO = "Sem prazo de fidelidade. Para encerrar, basta avisar com 30 dias de antecedência.";

export default function PaginaProposta() {
  const { estado, quadro, mudar, msg, salvo, entrar } = usarQuadro();
  const [id, setId] = useState("");
  const [p, setP] = useState<Proposta | null>(null);
  const [porte, setPorte] = useState<Porte>("medio"), [comSite, setComSite] = useState(false), [cid, setCid] = useState("Barra Velha");
  const [aviso, setAviso] = useState("");
  const nomes = useMemo(() => { const m = new Map<string, { nome: string; cidade: string; nicho: string; tel: string }>(); for (const l of quadro.leads ?? []) m.set(l.id, { nome: l.nome, cidade: "", nicho: l.nicho, tel: l.tel }); for (const e of quadro.empresas) m.set(e.id, { nome: e.nome, cidade: e.cidade, nicho: e.agora.categoria, tel: e.tel || m.get(e.id)?.tel || "" }); return m; }, [quadro]);

  function escolher(i: string) {
    setId(i); setAviso("");
    const x = nomes.get(i), emp = quadro.empresas.find((e) => e.id === i), pronta = quadro.propostas?.[i];
    const po = porteDe(x?.nicho ?? ""), c = x?.cidade && x.cidade in CIDADES ? x.cidade : "Barra Velha", s = sugerir(po, c, false);
    let marca = { nome: "Braza Labz", contato: "" }; try { marca = { ...marca, ...JSON.parse(localStorage.getItem("marca") ?? "{}") }; } catch { /* padrão */ }
    setPorte(po); setCid(c); setComSite(Boolean(pronta?.entregas.includes(ENTREGA_SITE)));
    setP(pronta ?? { v: 1, id: i || `nova-${Date.now()}`, nome: x?.nome ?? "", cidade: x?.cidade || c, data: dia(), validade: dia(10), quem: marca.nome, contato: marca.contato, problemas: emp ? prioridades(itensDoCliente(emp.agora)).slice(0, 8).map((k) => k.cliente.titulo) : [], entregas: ENTREGAS, tipo: "mensal", entrada: s.entrada, mensal: s.mensal, unico: s.unico, aviso: AVISO, obs: "", buscas: 0, chamam: 0, compram: 0, ticket: 0 });
  }
  useEffect(() => { if (estado === "pronto" && !p) escolher(new URLSearchParams(location.search).get("id") ?? ""); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [estado]);
  if (estado !== "pronto" || !p) return <main className="wrap analise"><Menu aba="/proposta" />{estado === "senha" ? <Entrada titulo="Proposta" entrar={entrar} msg={msg} /> : <p className="aviso">{msg || "Abrindo…"}</p>}</main>;

  const s = sugerir(porte, cid, comSite), set = (x: Partial<Proposta>) => setP({ ...p, ...x });
  const num = (k: "entrada" | "mensal" | "unico" | "buscas" | "chamam" | "compram" | "ticket", t: string, extra = "") => <div className="cresce" key={k}><label htmlFor={k}>{t}</label><input id={k} type="number" min={0} step="any" inputMode="decimal" value={p[k] || ""} placeholder={extra} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) })} /></div>;
  const site = (v: boolean) => { setComSite(v); set({ entregas: v ? [...new Set([...p.entregas, ENTREGA_SITE])] : p.entregas.filter((x) => x !== ENTREGA_SITE) }); };
  const link = async () => `${location.origin}/proposta/ver#${await codificar(p)}`;
  const guardar = () => mudar({ ...quadro, propostas: { ...quadro.propostas, [p.id]: p }, leads: quadro.leads?.map((l) => (l.id === p.id && ["achado", "abordado", "conversa"].includes(l.etapa) ? { ...l, etapa: "proposta" as const } : l)) });
  const copiar = async () => { try { await navigator.clipboard.writeText(await link()); setAviso("Link copiado."); } catch { setAviso("O navegador não deixou copiar. Use Abrir documento e copie o endereço."); } };
  const abrir = async (f: () => Promise<string>) => { const j = window.open("", "_blank"), u = await f(); if (j) { j.opener = null; j.location.href = u; } else location.href = u; };
  return <main className="wrap analise"><Menu aba="/proposta" />{msg && <p className="aviso erro" role="alert">{msg}</p>}
    <section className="painel nao-imprime">
      <div className="linha"><div className="cresce"><label htmlFor="em">Empresa</label><select id="em" value={id} onChange={(e) => escolher(e.target.value)}><option value="">Outra, vou digitar</option>{[...nomes].map(([k, x]) => <option key={k} value={k}>{x.nome}{quadro.propostas?.[k] ? " (proposta guardada)" : ""}</option>)}</select></div><div className="cresce"><label htmlFor="nm">Nome na proposta</label><input id="nm" value={p.nome} maxLength={200} onChange={(e) => set({ nome: e.target.value })} /></div></div>
      <fieldset className="grupo"><legend>Quanto cobrar</legend>
        <div className="linha"><div className="cresce"><label htmlFor="ci">Cidade</label><select id="ci" value={cid} onChange={(e) => { setCid(e.target.value); set({ cidade: e.target.value }); }}>{Object.keys(CIDADES).map((c) => <option key={c}>{c}</option>)}</select></div>
          <div className="cresce"><label htmlFor="po">Quanto a empresa ganha por venda</label><select id="po" value={porte} onChange={(e) => setPorte(e.target.value as Porte)}>{(Object.keys(PORTES) as Porte[]).map((k) => <option key={k} value={k}>{PORTES[k].nome}: {PORTES[k].ex}</option>)}</select></div></div>
        <label className="marca"><input type="checkbox" checked={comSite} onChange={(e) => site(e.target.checked)} /> Incluir site</label>
        <p className="sug">Sugestão: <b>{reais(s.entrada)}</b> de implantação e <b>{reais(s.mensal)}</b> por mês, ou <b>{reais(s.unico)}</b> uma vez só. Se negociar, não desça de {reais(s.minimo)} por mês.</p>
        <button type="button" className="btn ghost" onClick={() => set({ entrada: s.entrada, mensal: s.mensal, unico: s.unico })}>Usar esses valores</button></fieldset>
      <div className="linha"><div className="cresce"><label htmlFor="ti">Forma</label><select id="ti" value={p.tipo} onChange={(e) => set({ tipo: e.target.value as Proposta["tipo"], aviso: e.target.value === "mensal" ? AVISO : "Metade no início e metade na entrega.", entregas: e.target.value === "mensal" ? [...ENTREGAS, ...(comSite ? [ENTREGA_SITE] : [])] : [ENTREGAS[0], ENTREGAS[1], ENTREGAS[4], "Organização das fotos enviadas pela empresa", ...(comSite ? [ENTREGA_SITE] : [])] })}><option value="mensal">Gestão mensal</option><option value="unico">Trabalho único</option></select></div>{p.tipo === "mensal" ? <>{num("entrada", "Implantação (R$)")}{num("mensal", "Por mês (R$)")}</> : num("unico", "Valor único (R$)")}<div className="cresce"><label htmlFor="va">Válida até</label><input id="va" type="date" value={p.validade} onChange={(e) => e.target.value && set({ validade: e.target.value })} /></div></div>
      <div><label htmlFor="pr">O que encontramos, um por linha</label><textarea id="pr" value={p.problemas.join("\n")} rows={5} onChange={(e) => set({ problemas: e.target.value.split("\n").slice(0, 30) })} />{!p.problemas.length && <p className="dica">Se levar a empresa para o quadro antes, isto vem preenchido da análise.</p>}</div>
      <div><label htmlFor="en">O que vamos fazer, um por linha</label><textarea id="en" value={p.entregas.join("\n")} rows={7} onChange={(e) => set({ entregas: e.target.value.split("\n").slice(0, 30) })} /></div>
      <fieldset className="grupo"><legend>Quanto pode valer para a empresa</legend><p className="dica">Pergunte ao cliente a venda média. Deixe em branco para não mostrar a simulação.</p>
        {(quadro.demandas?.length ?? 0) > 0 && <div><label htmlFor="de">Puxar as buscas do nicho</label><select id="de" value="" onChange={(e) => { const d = quadro.demandas!.find((x) => x.id === e.target.value); if (d) set({ buscas: total(d) }); }}><option value="">Escolher</option>{quadro.demandas!.map((d) => <option key={d.id} value={d.id}>{d.nicho}, {d.cidade}: {total(d).toLocaleString("pt-BR")}</option>)}</select></div>}
        <div className="linha">{num("ticket", "Venda média (R$)")}{num("buscas", "Buscas por mês")}{num("chamam", "% que chama", "ex: 3")}{num("compram", "% que compra", "ex: 30")}</div></fieldset>
      <div className="linha"><div className="cresce"><label htmlFor="av">Condições</label><input id="av" value={p.aviso} maxLength={300} onChange={(e) => set({ aviso: e.target.value })} /></div><div className="cresce"><label htmlFor="ct">Seu contato</label><input id="ct" value={p.contato} maxLength={200} onChange={(e) => set({ contato: e.target.value })} placeholder="WhatsApp ou Instagram" /></div></div>
      <div><label htmlFor="ob">Observação</label><textarea id="ob" value={p.obs} maxLength={2000} rows={2} onChange={(e) => set({ obs: e.target.value })} /></div>
      <div className="linha envio"><button type="button" onClick={guardar} disabled={!p.nome.trim()}>Guardar proposta</button><button type="button" className="btn ghost" onClick={() => abrir(link)}>Abrir documento</button><button type="button" className="btn ghost" onClick={() => abrir(async () => linkZap(nomes.get(id)?.tel ?? "", `Olá! Como combinamos, aqui está a proposta para a ${p.nome}: ${await link()}`))}>Enviar pelo WhatsApp</button><button type="button" className="btn ghost" onClick={copiar}>Copiar link</button></div>
      <p className="dica" aria-live="polite">{salvo === "salvando" ? "Salvando…" : salvo === "salvo" ? "Guardada. Se a empresa está na Captação, ela foi para Proposta." : aviso || "O documento abre em outra aba, pronto para PDF."}</p>
    </section><DocProposta p={{ ...p, problemas: p.problemas.filter((x) => x.trim()), entregas: p.entregas.filter((x) => x.trim()) }} /></main>;
}
