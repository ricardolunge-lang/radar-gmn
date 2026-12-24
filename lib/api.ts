import type { Quadro } from "./quadro";
export class ErroApi extends Error { constructor(m: string, public status: number) { super(m); } }
export async function api<T>(url: string, corpo?: unknown, metodo = corpo === undefined ? "GET" : "POST"): Promise<T> {
  const r = await fetch(url, { method: metodo, cache: "no-store", headers: corpo === undefined ? {} : { "Content-Type": "application/json" }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  const j = await r.json().catch(() => ({ erro: "O servidor não respondeu direito. Tente de novo." }));
  if (!r.ok) throw new ErroApi(j.erro || "Algo deu errado. Tente de novo.", r.status);
  return j;
}
export type Guardado = { quadro: Quadro; versao: string | null };
export const lerQuadro = () => api<Guardado>("/api/quadro");
export const salvarQuadro = (g: Guardado) => api<{ versao: string }>("/api/quadro", g, "PUT");
