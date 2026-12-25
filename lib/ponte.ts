// Conversa com a extensão do Chrome (extensao/ponte.js).
export const VERSAO_MINIMA = 2;
export const temExtensao = () => typeof document !== "undefined" && Number((document.documentElement.dataset.brazaExt ?? "0").split(".")[0]) >= VERSAO_MINIMA;
export const extensaoVelha = () => typeof document !== "undefined" && !!document.documentElement.dataset.brazaExt && !temExtensao();
export type Lida = { id: string; nome: string; categorias: string[]; endereco: string; telefone: string; site: string; nota: number | null; avaliacoes: number; fotos: number; dono: boolean; lat: number | null; lng: number | null; horario: boolean; fechado: boolean };
type Recado = { de?: string; id?: string; etapa?: string; parcial?: unknown; fim?: boolean; dado?: unknown; erro?: string };
/** Pede um trabalho à extensão. A leitura abre abas em segundo plano, que fecham sozinhas. */
export function pedir<T>(tipo: "buscar" | "analisar" | "lote" | "posicoes", dados: Record<string, unknown>, aoAndar?: (etapa: string) => void, aoChegar?: (parcial: unknown) => void): Promise<T> {
  return new Promise((ok, nao) => {
    const id = crypto.randomUUID(); let relogio: ReturnType<typeof setTimeout>;
    const parar = () => { clearTimeout(relogio); removeEventListener("message", ouvir); };
    const vigiar = () => { clearTimeout(relogio); relogio = setTimeout(() => { parar(); nao(new Error("A extensão não respondeu. Recarregue a página e tente de novo.")); }, 60e3); };
    const ouvir = (e: MessageEvent) => {
      const m = e.data as Recado; if (e.source !== window || e.origin !== location.origin || m?.de !== "braza-ext" || m.id !== id) return;
      vigiar(); if (m.etapa) aoAndar?.(m.etapa); if (m.parcial) aoChegar?.(m.parcial);
      if (m.fim) { parar(); if (m.erro) nao(new Error(m.erro)); else ok(m.dado as T); }
    };
    addEventListener("message", ouvir); vigiar();
    postMessage({ para: "braza-ext", id, tipo, dados }, location.origin);
  });
}
