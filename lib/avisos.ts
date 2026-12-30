import webpush, { type PushSubscription } from "web-push";
import { alterar, lerArq } from "./guarda";
// Aviso no aparelho (notificação do navegador). As chaves nascem no primeiro uso e ficam no Blob privado.
type Avisos = { publica: string; privada: string; aparelhos: PushSubscription[] };
const ARQ = "avisos.json", VAZIO: Avisos = { publica: "", privada: "", aparelhos: [] }, DONO = "https://radar-gmn.vercel.app";
/** Só os serviços de notificação dos navegadores: o servidor não manda nada para outro endereço. */
const SERVICO = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/;
export function assinaturaValida(x: unknown): x is PushSubscription {
  const a = x as PushSubscription, t = (s: unknown, n: number) => typeof s === "string" && s.length > 0 && s.length <= n;
  if (!a || !t(a.endpoint, 1000) || !t(a.keys?.p256dh, 200) || !t(a.keys?.auth, 100)) return false;
  try { const u = new URL(a.endpoint); return u.protocol === "https:" && !u.port && SERVICO.test(u.hostname); } catch { return false; }
}
export async function chavePublica(): Promise<string> {
  const { dado } = await lerArq(ARQ, VAZIO); if (dado.publica) return dado.publica;
  return (await alterar(ARQ, VAZIO, (d) => { if (d.publica) return null; const k = webpush.generateVAPIDKeys(); return { ...d, publica: k.publicKey, privada: k.privateKey }; })).publica;
}
export const quantosAparelhos = async () => (await lerArq(ARQ, VAZIO)).dado.aparelhos.length;
export const ligarAparelho = (a: PushSubscription) => alterar(ARQ, VAZIO, (d) => ({ ...d, aparelhos: [...d.aparelhos.filter((x) => x.endpoint !== a.endpoint), { endpoint: a.endpoint, keys: { p256dh: a.keys.p256dh, auth: a.keys.auth } }].slice(-5) }));
export const desligarAparelho = (endpoint: string) => alterar(ARQ, VAZIO, (d) => (d.aparelhos.some((x) => x.endpoint === endpoint) ? { ...d, aparelhos: d.aparelhos.filter((x) => x.endpoint !== endpoint) } : null));
/** Manda para todos os aparelhos ligados. Falha de aviso nunca derruba o robô. */
export async function avisar(titulo: string, texto: string): Promise<number> {
  try {
    const { dado } = await lerArq(ARQ, VAZIO); if (!dado.aparelhos.length) return 0; const mortos: string[] = []; let foi = 0;
    await Promise.all(dado.aparelhos.map((a) => webpush.sendNotification(a, JSON.stringify({ titulo, texto }), { vapidDetails: { subject: DONO, publicKey: dado.publica, privateKey: dado.privada }, TTL: 12 * 3600, timeout: 10000 }).then(() => { foi++; }, (e: { statusCode?: number }) => { if (e.statusCode === 404 || e.statusCode === 410) mortos.push(a.endpoint); else console.error("Aviso", e.statusCode ?? "sem resposta"); })));
    if (mortos.length) await alterar(ARQ, VAZIO, (d) => ({ ...d, aparelhos: d.aparelhos.filter((x) => !mortos.includes(x.endpoint)) }));
    return foi;
  } catch (e) { console.error("Aviso", (e as Error).message); return 0; }
}
