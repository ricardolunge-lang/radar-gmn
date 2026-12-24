import { createHmac, timingSafeEqual } from "node:crypto";
// Só o quadro é privado. A senha é a APP_SENHA do Vercel e o aparelho fica liberado por um ano.
export const COOKIE = "quadro";
const senha = () => process.env.APP_SENHA?.trim() || (process.env.VERCEL ? "" : "teste");
const iguais = (a: string, b: string) => { const h = (s: string) => createHmac("sha256", "comparar").update(s).digest(); return timingSafeEqual(h(a), h(b)); };
export const passe = () => createHmac("sha256", senha()).update("quadro-v1").digest("hex");
export const senhaCerta = (s: string) => Boolean(senha()) && iguais(s.trim(), senha());
export function ehDono(req: Request): boolean {
  if (!senha()) return false;
  const c = (req.headers.get("cookie") ?? "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return Boolean(c) && iguais(c!, passe());
}
