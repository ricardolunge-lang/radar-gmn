import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Quadro } from "./quadro";
const ARQ = "quadro.json", LOCAL = join(tmpdir(), "analise-braza-quadro.json");
const noVercel = () => Boolean(process.env.VERCEL);
export class Conflito extends Error {}
const marca = (s: string) => createHash("sha256").update(s).digest("hex");

export async function ler(): Promise<{ quadro: Quadro; versao: string | null }> {
  if (!noVercel()) { try { const s = await readFile(LOCAL, "utf8"); return { quadro: JSON.parse(s), versao: marca(s) }; } catch { return { quadro: { empresas: [] }, versao: null }; } }
  const r = await get(ARQ, { access: "private", useCache: false });
  if (!r || r.statusCode !== 200) return { quadro: { empresas: [] }, versao: null };
  return { quadro: JSON.parse(await new Response(r.stream).text()), versao: r.blob.etag };
}
/** Só grava se ninguém gravou depois da leitura (ex.: celular e computador abertos juntos). */
export async function gravar(q: Quadro, versao: string | null): Promise<string> {
  const s = JSON.stringify(q);
  if (!noVercel()) { if ((await ler()).versao !== versao) throw new Conflito(); await writeFile(LOCAL, s); return marca(s); }
  if (!versao && (await ler()).versao) throw new Conflito();
  try { return (await put(ARQ, s, { access: "private", contentType: "application/json", addRandomSuffix: false, cacheControlMaxAge: 60, ...(versao ? { ifMatch: versao, allowOverwrite: true } : {}) })).etag; }
  catch (e) { if (e instanceof BlobPreconditionFailedError) throw new Conflito(); throw e; }
}
