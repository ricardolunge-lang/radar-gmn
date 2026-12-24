export const LADO = 5; // 5 x 5 pontos
export type Grade = { termo: string; espaco: number; pos: number[]; data: string }; // pos 0 = fora dos 20 primeiros
/** Pontos de norte para sul e de oeste para leste. O do meio é a empresa. */
export function pontos(lat: number, lng: number, km: number): { lat: number; lng: number }[] {
  const meio = (LADO - 1) / 2, dLat = km / 110.574, dLng = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  return Array.from({ length: LADO * LADO }, (_, i) => ({ lat: lat + (meio - Math.floor(i / LADO)) * dLat, lng: lng + ((i % LADO) - meio) * dLng }));
}
export const faixaPos = (p: number) => (p === 0 ? "fora" : p <= 3 ? "topo" : p <= 10 ? "meio" : "baixo");
export function resumoGrade(g: Grade) {
  const top3 = g.pos.filter((p) => p > 0 && p <= 3).length, top10 = g.pos.filter((p) => p > 0 && p <= 10).length;
  return { top3, top10, fora: g.pos.filter((p) => p === 0).length, total: g.pos.length };
}
export function gradeValida(g: unknown): g is Grade {
  const x = g as Grade;
  return !!x && typeof x.termo === "string" && x.termo.length < 200 && typeof x.data === "string" && typeof x.espaco === "number" && Array.isArray(x.pos) && x.pos.length === LADO * LADO && x.pos.every((p) => Number.isInteger(p) && p >= 0 && p <= 20);
}
