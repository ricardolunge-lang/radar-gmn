import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Quadro } from "./quadro";
const local = (arq: string) => join(tmpdir(), `analise-braza-${arq}`);
const noVercel = () => Boolean(process.env.VERCEL);
export class Conflito extends Error {}
const marca = (s: string) => createHash("sha256").update(s).digest("hex");

export async function lerArq<T>(arq: string, padrao: T): Promise<{ dado: T; versao: string | null }> {
  if (!noVercel()) { try { const s = await readFile(local(arq), "utf8"); return { dado: JSON.parse(s), versao: marca(s) }; } catch { return { dado: padrao, versao: null }; } }
  const r = await get(arq, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200) return { dado: padrao, versao: null };
  return { dado: JSON.parse(await new Response(r.stream).text()), versao: r.blob.etag };
}
/** Só grava se ninguém gravou depois da leitura (ex.: celular e computador abertos juntos). */
export async function gravarArq(arq: string, dado: unknown, versao: string | null): Promise<string> {
  const s = JSON.stringify(dado);
  if (!noVercel()) { if ((await lerArq(arq, null)).versao !== versao) throw new Conflito(); await writeFile(local(arq), s); return marca(s); }
  if (!versao && (await lerArq(arq, null)).versao) throw new Conflito();
  try { return (await put(arq, s, { access: "private", contentType: "application/json", addRandomSuffix: false, cacheControlMaxAge: 60, ...(versao ? { ifMatch: versao, allowOverwrite: true } : {}) })).etag; }
  catch (e) { if (e instanceof BlobPreconditionFailedError) throw new Conflito(); throw e; }
}
// Mudanças no mesmo servidor entram em fila; entre servidores diferentes, quem protege é a versão do arquivo.
let fila: Promise<unknown> = Promise.resolve();
export function alterar<T>(arq: string, padrao: T, muda: (d: T) => T | null): Promise<T> {
  const vez = fila.then(() => alterarAgora(arq, padrao, muda)); fila = vez.catch(() => {}); return vez;
}
/** Lê, muda e grava, tentando de novo se outra gravação passou na frente. A mudança devolve null para não gravar. */
async function alterarAgora<T>(arq: string, padrao: T, muda: (d: T) => T | null): Promise<T> {
  for (let i = 0; ; i++) {
    const { dado, versao } = await lerArq(arq, padrao), novo = muda(dado);
    if (novo === null) return dado;
    try { await gravarArq(arq, novo, versao); return novo; } catch (e) { if (!(e instanceof Conflito) || i > 4) throw e; await new Promise((r) => setTimeout(r, 60 * (i + 1) + Math.random() * 120)); }
  }
}
export const ler = async () => { const { dado, versao } = await lerArq<Quadro>("quadro.json", { empresas: [] }); return { quadro: dado, versao }; };
export const gravar = (q: Quadro, versao: string | null) => gravarArq("quadro.json", q, versao);
