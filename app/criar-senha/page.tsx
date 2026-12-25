"use client";
import { useEffect, useRef, useState } from "react";
import { Menu } from "@/componentes/menu";
import "@/componentes/analise.css";
import "@/componentes/quadro.css";
export default function CriarSenha() {
  const [senha, setSenha] = useState(""), [de, setDe] = useState(""), [ver, setVer] = useState(false), [msg, setMsg] = useState(""), [fase, setFase] = useState<"" | "salvando" | "ok">("");
  const codigo = useRef("");
  useEffect(() => { codigo.current = location.hash.slice(1); if (!codigo.current) setMsg("Abra esta página pelo link completo que você recebeu."); history.replaceState(null, "", "/criar-senha"); }, []);
  async function salvar(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (senha.trim().length < 8) return setMsg("Use pelo menos 8 letras ou números.");
    if (senha !== de) return setMsg("As duas senhas estão diferentes.");
    setFase("salvando");
    try { const r = await fetch("/api/entrar", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo: codigo.current, senha }) }); if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não consegui salvar. Tente de novo."); setFase("ok"); }
    catch (x) { setMsg((x as Error).message); setFase(""); }
  }
  return <main className="wrap analise"><Menu aba="/captacao" />{fase === "ok" ? <div className="entrar"><h1>Senha criada</h1><p>Este aparelho já está liberado. Nos outros, digite a senha uma vez.</p><a className="btn" href="/captacao">Abrir a Captação</a></div> :
    <form className="entrar" onSubmit={salvar}><h1>Crie sua senha</h1><p>Ela abre a Captação e o Meu quadro. Anote antes de salvar.</p>
      <label htmlFor="s1">Senha nova</label><input id="s1" type={ver ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" value={senha} maxLength={200} onChange={(e) => setSenha(e.target.value)} required autoFocus />
      <label htmlFor="s2">Repita a senha</label><input id="s2" type={ver ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" value={de} maxLength={200} onChange={(e) => setDe(e.target.value)} required />
      <label className="ver"><input type="checkbox" checked={ver} onChange={() => setVer(!ver)} /> Mostrar a senha</label><button disabled={fase === "salvando"}>{fase === "salvando" ? "Salvando…" : "Salvar senha"}</button>{msg && <p className="aviso erro" role="alert">{msg}</p>}</form>}</main>;
}
