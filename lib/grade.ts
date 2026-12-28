import { simples } from "./analise";
export const LADO = 5; // 5 x 5 pontos
export type Grade = { termo: string; espaco: number; pos: number[]; data: string; lat?: number; lng?: number; agua?: number[]; vistas?: number }; // pos 0 = fora dos 20 primeiros; agua = pontos que caem no mar ou em rio e não contam; vistas = quantas empresas o Google mostrou num ponto típico
/** Pontos de norte para sul e de oeste para leste. O do meio é a empresa. */
export function pontos(lat: number, lng: number, km: number): { lat: number; lng: number }[] {
  const meio = (LADO - 1) / 2, dLat = km / 110.574, dLng = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  return Array.from({ length: LADO * LADO }, (_, i) => ({ lat: lat + (meio - Math.floor(i / LADO)) * dLat, lng: lng + ((i % LADO) - meio) * dLng }));
}
export const faixaPos = (p: number) => (p === 0 ? "fora" : p <= 3 ? "topo" : p <= 10 ? "meio" : "baixo");
export function resumoGrade(g: Grade) {
  const pos = g.pos.filter((_, i) => !g.agua?.includes(i)), top3 = pos.filter((p) => p > 0 && p <= 3).length, top10 = pos.filter((p) => p > 0 && p <= 10).length;
  return { top3, top10, fora: pos.filter((p) => p === 0).length, total: pos.length };
}
export function gradeValida(g: unknown): g is Grade {
  const x = g as Grade;
  return !!x && typeof x.termo === "string" && x.termo.length < 200 && typeof x.data === "string" && typeof x.espaco === "number" && Array.isArray(x.pos) && x.pos.length === LADO * LADO && x.pos.every((p) => Number.isInteger(p) && p >= 0 && p <= 20)
    && (x.lat === undefined || (Number.isFinite(x.lat) && Math.abs(x.lat) <= 85)) && (x.lng === undefined || (Number.isFinite(x.lng) && Math.abs(x.lng) <= 180))
    && (x.vistas === undefined || (Number.isInteger(x.vistas) && x.vistas >= 0 && x.vistas <= 100))
    && (x.agua === undefined || (Array.isArray(x.agua) && x.agua.length <= 25 && x.agua.every((i) => Number.isInteger(i) && i >= 0 && i < 25)));
}

/** O resultado em uma ou duas frases que qualquer pessoa entende. */
export function explicarGrade(g: Grade): string {
  const p = g.pos[(LADO * LADO - 1) / 2], r = resumoGrade(g), quem = `Quem pesquisa "${g.termo}" ao lado da empresa`;
  const perto = p === 0 ? `${quem} não a encontra entre os 20 primeiros.` : p === 1 ? `${quem} a encontra em 1º lugar.` : `${quem} a encontra em ${p}º lugar, com ${p - 1} ${p === 2 ? "concorrente" : "concorrentes"} na frente.`;
  const resto = r.top3 === 0 ? `Em nenhum dos ${r.total} pontos medidos ela fica entre os 3 primeiros.` : r.top3 === r.total ? `Ela fica entre os 3 primeiros em todos os ${r.total} pontos medidos.` : `Ela fica entre os 3 primeiros em ${r.top3} dos ${r.total} pontos medidos.`;
  return `${perto} ${resto}`;
}

/** O que mostrar por região: o miolo de 3 x 3 pontos em volta da empresa e as quatro bordas. Região toda na água fica de fora. */
export function regioes(g: Grade): { nome: string; melhor: number; top3: number; total: number }[] {
  const R: [string, (l: number, c: number) => boolean][] = [["Perto da empresa", (l, c) => l > 0 && l < 4 && c > 0 && c < 4], ["Norte", (l) => l === 0], ["Sul", (l) => l === 4], ["Leste", (l, c) => c === 4 && l > 0 && l < 4], ["Oeste", (l, c) => c === 0 && l > 0 && l < 4]];
  return R.flatMap(([nome, dentro]) => {
    const p = g.pos.filter((_, i) => dentro(Math.floor(i / LADO), i % LADO) && !g.agua?.includes(i)), achou = p.filter((x) => x > 0);
    return p.length ? [{ nome, melhor: achou.length ? Math.min(...achou) : 0, top3: achou.filter((x) => x <= 3).length, total: p.length }] : [];
  });
}
/** "Dentista em Barra Velha, SC" vira "dentista": o ponto do mapa já diz a cidade. */
export function termoDeBusca(nicho: string, cidade: string): string {
  const t = nicho.trim().replace(/[\s,-]+[A-Z]{2}$/, ""), c = simples(cidade.trim()), s = simples(t);
  const fim = c && s.length === t.length && s.endsWith(` ${c}`) ? t.slice(0, -c.length) : c && s.length === t.length ? t : nicho;
  return fim.trim().replace(/(?:[\s,-]+(?:em|no|na|de))?[\s,-]*$/i, "").toLowerCase().slice(0, 100);
}
const VALE = 7; // dias em que uma medição serve sem medir de novo
/** A medição mais nova que ainda vale para esta busca. Evita gastar consultas ao reabrir a mesma empresa. */
export function aproveitar(l: unknown[], termo: string, espaco: number, agora = Date.now()): Grade | null {
  return l.filter(gradeValida).filter((g) => g.termo === termo && g.espaco === espaco && agora - Date.parse(g.data) < VALE * 864e5).sort((a, b) => b.data.localeCompare(a.data))[0] ?? null;
}
/** Avisa quando o resultado é verdadeiro mas diz pouco: quase ninguém disputa a busca, ou deu 1º em tudo. */
export function poucoDisputada(g: Grade): string | null {
  const r = resumoGrade(g), v = g.vistas;
  if (v !== undefined && v < 5 && r.top3) return `Nesta busca o Google mostrou só ${v} ${v === 1 ? "empresa" : "empresas"} por ponto. Ficar na frente aqui quer dizer pouco.`;
  return g.pos.every((p, i) => p === 1 || g.agua?.includes(i)) ? `Deu 1º em todos os pontos${v === undefined ? ". Isso é comum quando poucas empresas disputam a busca" : `, entre ${v} empresas por ponto`}. Teste outra busca para ver onde ela perde.` : null;
}
