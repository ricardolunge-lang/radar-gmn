// Sugestão de preço. Base: faixas de mercado pesquisadas em dez/2026 (gestão do perfil de R$ 197 a R$ 1.200 por mês; ajuste único de R$ 297 a R$ 1.500)
// e o que os clientes da região já pagam ao Ricardo. O peso da cidade é estimativa: não existe pesquisa de preço por município.
import { simples } from "./analise";
export const CIDADES: Record<string, number> = { "Barra Velha": 1, "Balneário Piçarras": 1.05, Penha: 1, "Balneário Barra do Sul": 0.9, Araquari: 1, "São Francisco do Sul": 1 };
export type Porte = "baixo" | "medio" | "alto";
export const PORTES: Record<Porte, { nome: string; ex: string; mensal: number; unico: number }> = {
  baixo: { nome: "Venda pequena", ex: "barbearia, salão, lanchonete, pet shop", mensal: 397, unico: 797 },
  medio: { nome: "Venda média", ex: "estética, vidraçaria, oficina, academia, restaurante", mensal: 497, unico: 997 },
  alto: { nome: "Venda grande", ex: "médico, dentista, advogado, imobiliária, loja de carros", mensal: 697, unico: 1397 },
};
const ALTO = /medic|dentist|odonto|implant|advoga|imobili|imove|corretor|construt|veicul|carro|concession|cirurg|dermato|clinica especial|arquitet|energia solar/, BAIXO = /barbe|cabele|salao|lanch|padar|pet|agropec|agricult|pecuari|suprimentos para animais|manicure|papelar|mercado|sorvet|cafe|costur|flor/;
export const porteDe = (nicho: string): Porte => { const s = simples(nicho); return ALTO.test(s) ? "alto" : BAIXO.test(s) ? "baixo" : "medio"; };
/** Termina em 47 ou 97. */
const redondo = (v: number) => Math.round((v + 3) / 50) * 50 - 3;
export function sugerir(porte: Porte, cidade: string, comSite: boolean) {
  const f = CIDADES[cidade] ?? 1, p = PORTES[porte];
  const mensal = redondo(p.mensal * f + (comSite ? 400 : 0)), entrada = redondo(p.mensal * f + (comSite ? 600 : 0)), unico = redondo(p.unico * f + (comSite ? 700 : 0));
  return { mensal, entrada, unico, minimo: Math.max(347, redondo(mensal * 0.8)) };
}
export const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
