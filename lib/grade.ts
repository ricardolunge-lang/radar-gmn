export const LADO = 5; // 5 x 5 pontos
export type Grade = { termo: string; espaco: number; pos: number[]; data: string; lat?: number; lng?: number; agua?: number[] }; // pos 0 = fora dos 20 primeiros; agua = pontos que caem no mar ou em rio e não contam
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
    && (x.agua === undefined || (Array.isArray(x.agua) && x.agua.length <= 25 && x.agua.every((i) => Number.isInteger(i) && i >= 0 && i < 25)));
}

/** O resultado em uma ou duas frases que qualquer pessoa entende. */
export function explicarGrade(g: Grade): string {
  const p = g.pos[(LADO * LADO - 1) / 2], r = resumoGrade(g), quem = `Quem pesquisa "${g.termo}" ao lado da empresa`;
  const perto = p === 0 ? `${quem} não a encontra entre os 20 primeiros.` : p === 1 ? `${quem} a encontra em 1º lugar.` : `${quem} a encontra em ${p}º lugar, com ${p - 1} ${p === 2 ? "concorrente" : "concorrentes"} na frente.`;
  const resto = r.top3 === 0 ? `Em nenhum dos ${r.total} pontos medidos ela fica entre os 3 primeiros.` : r.top3 === r.total ? `Ela fica entre os 3 primeiros em todos os ${r.total} pontos medidos.` : `Ela fica entre os 3 primeiros em ${r.top3} dos ${r.total} pontos medidos.`;
  return `${perto} ${resto}`;
}
