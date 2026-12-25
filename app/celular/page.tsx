"use client";
import { useEffect, useState } from "react";
import { api, ErroApi } from "@/lib/api";
import { Menu } from "@/componentes/menu";
import { Entrada } from "@/componentes/usarquadro";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
type Estado = { ligado: boolean; saldo: number | null };
export default function Celular() {
  const [e, setE] = useState<Estado | null>(null), [senha, setSenha] = useState(false), [chave, setChave] = useState(""), [msg, setMsg] = useState(""), [indo, setIndo] = useState(false), [trocar, setTrocar] = useState(false);
  const ver = () => api<Estado>("/api/conexao").then((x) => { setE(x); setSenha(false); }).catch((x) => { if (x instanceof ErroApi && x.status === 401) setSenha(true); else setMsg((x as Error).message); });
  useEffect(() => { ver(); }, []);
  async function entrar(s: string) { setMsg(""); try { await api("/api/entrar", { senha: s }); await ver(); } catch (x) { setMsg((x as Error).message); } }
  async function salvar(c: string) { setMsg(""); setIndo(true); try { setE(await api<Estado>("/api/conexao", { chave: c }, "PUT")); setChave(""); setTrocar(false); } catch (x) { setMsg((x as Error).message); } finally { setIndo(false); } }
  if (senha) return <main className="wrap analise"><Menu aba="/captacao" /><Entrada titulo="Usar no celular" entrar={entrar} msg={msg} /></main>;
  return <main className="wrap analise"><Menu aba="/captacao" /><article className="passos-ext"><h1>Usar no celular</h1>
    {!e ? <p>{msg || "Abrindo…"}</p> : e.ligado && !trocar ? <><p><b>Está ligado.</b> A busca e o relatório já funcionam no celular.</p>{e.saldo !== null && <p>Restam {e.saldo.toLocaleString("pt-BR")} consultas.</p>}
      <p>Uma busca de clientes gasta de 3 a 15 consultas. Um relatório gasta cerca de 8. Medir a posição na cidade gasta até 75.</p>
      <p><a className="btn" href="/captacao">Abrir a Captação</a></p><div className="acoes"><button type="button" className="btn ghost" onClick={() => setTrocar(true)}>Trocar a chave</button><button type="button" className="btn ghost" disabled={indo} onClick={() => salvar("")}>Desligar</button></div>{msg && <p className="aviso erro">{msg}</p>}</> : <>
      <p>No celular não há extensão, então os dados vêm de um serviço chamado Serper. Você liga uma vez e vale para todos os aparelhos.</p>
      <ol><li>Abra <a href="https://serper.dev" target="_blank" rel="noreferrer">serper.dev</a>, toque em <b>Sign up</b> e crie a conta.</li><li>Confirme o e-mail que eles enviarem.</li><li>No menu, toque em <b>API Keys</b> e copie a chave.</li><li>Cole aqui embaixo e toque em <b>Ligar</b>.</li></ol>
      <form className="entrar" style={{ margin: 0 }} onSubmit={(ev) => { ev.preventDefault(); salvar(chave); }}><label htmlFor="ch">Chave do Serper</label><input id="ch" type="password" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={chave} maxLength={200} onChange={(ev) => setChave(ev.target.value)} required /><button disabled={indo}>{indo ? "Conferindo…" : "Ligar"}</button>{msg && <p className="aviso erro" role="alert">{msg}</p>}</form></>}
  </article></main>;
}
