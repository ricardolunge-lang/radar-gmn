import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { gravarArq, lerArq } from "./guarda";
// Quadro e Captação são privados. A senha criada pelo dono fica no Blob só como resumo (scrypt).
// Enquanto ele não cria, vale a APP_SENHA do Vercel. O aparelho fica liberado por um ano.
export const COOKIE = "quadro";
/** Link de uso único para criar a senha: aqui fica só o resumo do código. Para gerar outro, troque os dois valores. */
const CONVITE = { resumo: "be7d7fb8afeb094d82d2e9fdc0b934a61a0db770b57d6889489b9d6385cb0836", ate: Date.UTC(2026, 11, 28) };
type Guardada = { sal: string; resumo: string; segredo: string; convite: string };
const ARQ = "senha.json";
let copia: { dado: Guardada | null; em: number } | null = null;
async function guardada(novaMesmo = false): Promise<Guardada | null> {
  const idade = copia ? Date.now() - copia.em : Infinity;
  if (idade > 10 * 60e3 || (novaMesmo && idade > 10e3)) copia = { dado: (await lerArq<Guardada | null>(ARQ, null)).dado, em: Date.now() };
  return copia!.dado;
}
const resumir = (s: string, sal: string) => new Promise<string>((ok, nao) => scrypt(s, sal, 32, (e, r) => (e ? nao(e) : ok(r.toString("hex")))));
const antiga = () => process.env.APP_SENHA?.trim() || (process.env.VERCEL ? "" : "teste");
const iguais = (a: string, b: string) => { const h = (s: string) => createHmac("sha256", "comparar").update(s).digest(); return timingSafeEqual(h(a), h(b)); };
const passeDe = (g: Guardada | null) => { const chave = g ? g.segredo : antiga(); return chave ? createHmac("sha256", chave).update("quadro-v1").digest("hex") : ""; };
export const passe = async () => passeDe(await guardada());
export async function senhaCerta(s: string): Promise<boolean> {
  const g = await guardada(true);
  return g ? iguais(await resumir(s.trim(), g.sal), g.resumo) : Boolean(antiga()) && iguais(s.trim(), antiga());
}
export async function ehDono(req: Request): Promise<boolean> {
  const c = (req.headers.get("cookie") ?? "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!c) return false;
  for (const nova of [false, true]) { const p = passeDe(await guardada(nova)); if (p && iguais(c, p)) return true; } // a senha pode ter sido trocada em outro servidor
  return false;
}
/** Cria a senha com o link de uso único. Devolve o motivo quando não pode. */
export async function criarSenha(codigo: string, senha: string): Promise<string | null> {
  const r = createHash("sha256").update(codigo).digest("hex");
  if (!iguais(r, CONVITE.resumo) || Date.now() > CONVITE.ate) return "Este link não vale mais. Peça outro.";
  const { dado, versao } = await lerArq<Guardada | null>(ARQ, null);
  if (dado?.convite === r) return "Este link já foi usado. Entre com a senha que você criou.";
  const sal = randomBytes(16).toString("hex"), nova: Guardada = { sal, resumo: await resumir(senha.trim(), sal), segredo: randomBytes(32).toString("hex"), convite: r };
  await gravarArq(ARQ, nova, versao); copia = { dado: nova, em: Date.now() };
  return null;
}
