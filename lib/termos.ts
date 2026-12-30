import { simples } from "./analise";
import { NICHOS } from "./demanda";
// O nome da categoria no Google nem sempre é o que o cliente digita. "Agricultura e pecuária" quase ninguém pesquisa; "agropecuária", sim.
const DIGITA: [RegExp, string][] = [
  [/agricultura|agropecuari|produtos agricolas|insumos agricolas|loja de racao/, "agropecuária"], [/pet shop|animais de estimacao/, "pet shop"], [/veterinari/, "veterinário"],
  [/odontolog|dentista|dentari|ortodont/, "dentista"], [/estetica automotiva|lava.?(rapido|jato)|lavagem de (carro|auto)/, "lava rápido"], [/estetic|esteticista/, "clínica de estética"],
  [/dermatolog/, "dermatologista"], [/ginecolog/, "ginecologista"], [/pediatr/, "pediatra"], [/psicolog/, "psicólogo"], [/fisioterap/, "fisioterapeuta"], [/nutricion/, "nutricionista"], [/quiropra/, "quiropraxia"], [/clinica medica|^medico|centro medico/, "clínica médica"], [/otica|optometr|oculos/, "ótica"], [/farmacia|drogaria/, "farmácia"],
  [/advogad|advocacia|juridic/, "advogado"], [/contab|contador/, "contador"], [/imobiliari|\bimove(l|is)\b|^corretor(a|es|as)?$/, "imobiliária"], [/\bseguros?\b|seguradora/, "corretora de seguros"], [/bicicl|\bbikes?\b/, "bicicletaria"],
  [/barbear/, "barbearia"], [/manicure|unhas/, "manicure"], [/salao de beleza|cabelere?ir/, "salão de beleza"], [/academia|fitness|musculacao/, "academia"], [/pilates/, "pilates"],
  [/auto eletric|eletrica automotiva/, "auto elétrica"], [/oficina|mecanic|reparo automotivo|conserto de (carro|auto)/, "oficina mecânica"], [/borrachar|pneu/, "borracharia"], [/funilaria|lanternagem/, "funilaria"], [/autopecas|pecas (de|para) (auto|carro)/, "autopeças"],
  [/vidrac|vidro/, "vidraçaria"], [/material de construcao|materiais de construcao/, "material de construção"], [/\bmoveis/, "loja de móveis"], [/eletricista/, "eletricista"], [/encanador|hidraulic/, "encanador"], [/ar.condicionado/, "ar condicionado"], [/marcenar/, "marcenaria"], [/serralh/, "serralheria"],
  [/pizzaria/, "pizzaria"], [/hamburg/, "hamburgueria"], [/padaria|panificadora/, "padaria"], [/confeitaria/, "confeitaria"], [/sushi|japones/, "comida japonesa"], [/restaurante/, "restaurante"], [/supermercado|mercearia|mercado/, "supermercado"], [/acougue/, "açougue"], [/floricultura|florista/, "floricultura"], [/hotel/, "hotel"], [/pousada/, "pousada"],
  [/roupa|vestuario|moda|boutique/, "loja de roupas"], [/celular/, "conserto de celular"], [/informatica|computador/, "assistência técnica de informática"],
];
/** O que um cliente digitaria para achar uma empresa desta categoria. Sem correspondência, fica a própria categoria. */
export function termoDoCliente(categoria: string): string {
  const c = simples(categoria);
  return DIGITA.find(([r]) => r.test(c))?.[1] ?? categoria.toLowerCase().trim().slice(0, 100);
}
const familia = (s: string) => DIGITA.find(([r]) => r.test(simples(s).trim()))?.[1];
/** Palavras que aparecem em vários ramos e, sozinhas, não dizem qual é. */
const VAGAS = /^(lojas?|clinicas?|centros?|casas?|servicos?|empresas?|agencias?|oficinas?|assistencias?|tecnicas?|tecnicos?|vendas?|consultori[ao]s?|escritorios?|corretor(a|es|as)?|profissional|especialistas?|para|com|das|dos|de|da|do|em|e)$/;
/** Tudo o que foi digitado é palavra de ramo? "Imobiliária" é; "Padaria Central" não, porque "central" não descreve ramo nenhum. */
export function soRamo(digitado: string, categorias: string[]): boolean {
  const conhecidas = simples([...categorias, ...DIGITA.map((x) => x[1]), ...Object.values(NICHOS).flat()].join(" ")).split(/[^a-z0-9]+/);
  return simples(digitado).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !VAGAS.test(w)).every((w) => conhecidas.some((c) => c.length > 2 && c.startsWith(w.slice(0, 6))));
}
/** Quem procura médico aceita qualquer especialidade. Dentista e veterinário têm nome parecido, mas são outro ramo. */
const MEDICO = "clínica médica", MEDICAS = new Set([MEDICO, "dermatologista", "ginecologista", "pediatra"]);
const ESPECIALIDADE = /cardiolog|ortoped|oftalmolog|psiquiatr|neurolog|urolog|nefrolog|endocrin|gastroenter|otorrino|reumatolog|oncolog|hematolog|geriatr|pneumolog|proctolog|angiolog|vascular|cirurgia(o)? plastic|clinico geral|\bmedica\b/;
const ehMedico = (t: string) => { const g = familia(t); return g ? MEDICAS.has(g) : ESPECIALIDADE.test(simples(t)); };
type Ramo = { nome: string; categorias: string[] };
/**
 * Só as empresas do ramo pedido. O Google completa listas curtas com qualquer coisa que tenha perto: "imobiliária" num bairro pequeno traz agropecuária.
 * Vale a categoria ou o nome, porque há corretor cadastrado como "Construtora". Ramo fora da lista DIGITA, com pouca gente reconhecida, também aceita as categorias que se repetem na primeira busca.
 */
export function doRamo<T>(l: T[], nicho: string, ler: (x: T) => Ramo, primeira: T[] = l.slice(0, 20)): T[] {
  const f = familia(nicho), todas = simples(nicho).split(/[^a-z0-9]+/).filter((w) => w.length > 2), fortes = todas.filter((w) => !VAGAS.test(w)), raizes = (fortes.length ? fortes : todas).map((w) => w.slice(0, 6));
  if (!f && !raizes.length) return l;
  const direto = ({ nome, categorias }: Ramo) => f === MEDICO ? !["dentista", "veterinário"].includes(familia(categorias[0] ?? "") ?? "") && [nome, ...categorias].some((t) => ehMedico(t) || simples(t).split(/[^a-z0-9]+/).some((w) => raizes.some((r) => w.startsWith(r)))) : [nome, ...categorias].some((t) => (f && familia(t) === f) || simples(t).split(/[^a-z0-9]+/).some((w) => raizes.some((r) => w.startsWith(r))));
  const conta = new Map<string, number>(); if (!f && primeira.filter((x) => direto(ler(x))).length < 3) for (const x of primeira) { const c = ler(x).categorias[0]; if (c) conta.set(c, (conta.get(c) ?? 0) + 1); }
  return l.filter((x) => { const r = ler(x); return direto(r) || (conta.get(r.categorias[0]) ?? 0) >= 2; });
}
/** Outras buscas do mesmo ramo, para testar com um toque. */
export function outrasBuscas(categorias: string[], termo: string): string[] {
  const base = [...new Set(categorias.map(termoDoCliente))].filter(Boolean), t = termo.trim().toLowerCase();
  const ramo = Object.values(NICHOS).find((l) => l.includes(t)) ?? Object.values(NICHOS).find((l) => l.includes(base[0])) ?? [];
  return [...new Set([...base, ...ramo])].filter((x) => x !== t).slice(0, 6);
}
