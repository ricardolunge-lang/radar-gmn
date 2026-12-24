"use client";
import { useEffect, useRef, useState } from "react";
import { api, ErroApi, lerQuadro, salvarQuadro } from "@/lib/api";
import type { Quadro } from "@/lib/quadro";
/** Lê e salva a área privada (quadro e captação usam o mesmo arquivo). */
export function usarQuadro() {
  const [estado, setEstado] = useState<"carregando" | "senha" | "pronto">("carregando");
  const [quadro, setQuadro] = useState<Quadro>({ empresas: [] });
  const [msg, setMsg] = useState("");
  const [salvo, setSalvo] = useState<"" | "salvando" | "salvo">("");
  const versao = useRef<string | null>(null), pendente = useRef<Quadro | null>(null), gravando = useRef(false), relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  async function carregar() {
    try { const g = await lerQuadro(); versao.current = g.versao; setQuadro(g.quadro); setEstado("pronto"); }
    catch (e) { if (e instanceof ErroApi && e.status === 401) setEstado("senha"); else setMsg(`${(e as Error).message} Atualize a página.`); }
  }
  useEffect(() => { carregar(); }, []);
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (pendente.current || gravando.current) e.preventDefault(); }; addEventListener("beforeunload", f); return () => removeEventListener("beforeunload", f); }, []);
  async function enviar() {
    if (gravando.current || !pendente.current) return;
    gravando.current = true; const lote = pendente.current; pendente.current = null; let tentar = false;
    try { versao.current = (await salvarQuadro({ quadro: lote, versao: versao.current })).versao; setSalvo("salvo"); setMsg(""); }
    catch (e) {
      setSalvo("");
      if (e instanceof ErroApi && e.status === 409) { pendente.current = null; setMsg(e.message); await carregar(); }
      else { pendente.current ??= lote; if (e instanceof ErroApi && e.status === 401) setEstado("senha"); else { tentar = true; setMsg("Não consegui salvar. Vou tentar de novo em alguns segundos."); } }
    }
    gravando.current = false;
    if (pendente.current && !relogio.current) { if (tentar) agendar(6000); else if (versao.current !== undefined) agendar(50); }
  }
  function agendar(ms: number) { clearTimeout(relogio.current); relogio.current = setTimeout(() => { relogio.current = undefined; enviar(); }, ms); }
  function mudar(q: Quadro) { setQuadro(q); pendente.current = q; setSalvo("salvando"); agendar(2500); } // espera a pessoa parar de mexer: as gravações têm limite mensal
  async function entrar(senha: string) {
    setMsg("");
    try { await api("/api/entrar", { senha }); if (pendente.current) { setEstado("pronto"); agendar(50); } else await carregar(); } catch (x) { setMsg((x as Error).message); }
  }
  return { estado, quadro, mudar, msg, salvo, entrar };
}
export function Entrada({ titulo, entrar, msg }: { titulo: string; entrar: (s: string) => void; msg: string }) {
  const [senha, setSenha] = useState(""), [ver, setVer] = useState(false);
  return <form className="entrar" onSubmit={(e) => { e.preventDefault(); entrar(senha); }}><h1>{titulo}</h1><p>Esta parte é só sua. A senha é pedida uma vez em cada aparelho.</p><label htmlFor="senha">Senha</label>
    <input id="senha" type={ver ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus />
    <label className="ver"><input type="checkbox" checked={ver} onChange={() => setVer(!ver)} /> Mostrar a senha</label><button>Entrar</button>{msg && <p className="aviso erro" role="alert">{msg}</p>}</form>;
}
