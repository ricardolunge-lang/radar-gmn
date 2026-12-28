import { simples } from "./analise";
import { NICHOS } from "./demanda";
// O nome da categoria no Google nem sempre é o que o cliente digita. "Agricultura e pecuária" quase ninguém pesquisa; "agropecuária", sim.
const DIGITA: [RegExp, string][] = [
  [/agricultura|agropecuari|produtos agricolas|insumos agricolas|loja de racao/, "agropecuária"], [/pet shop|animais de estimacao/, "pet shop"], [/veterinari/, "veterinário"],
  [/odontolog|dentista|dentari|ortodont/, "dentista"], [/estetica automotiva|lava.?(rapido|jato)|lavagem de (carro|auto)/, "lava rápido"], [/estetic|esteticista/, "clínica de estética"],
  [/dermatolog/, "dermatologista"], [/ginecolog/, "ginecologista"], [/pediatr/, "pediatra"], [/psicolog/, "psicólogo"], [/fisioterap/, "fisioterapeuta"], [/nutricion/, "nutricionista"], [/quiropra/, "quiropraxia"], [/clinica medica|^medico|centro medico/, "clínica médica"], [/otica|optometr|oculos/, "ótica"], [/farmacia|drogaria/, "farmácia"],
  [/advogad|advocacia|juridic/, "advogado"], [/contab|contador/, "contador"], [/imobiliari|corretor.* de imoveis/, "imobiliária"],
  [/barbear/, "barbearia"], [/manicure|unhas/, "manicure"], [/salao de beleza|cabelere?ir/, "salão de beleza"], [/academia|fitness|musculacao/, "academia"], [/pilates/, "pilates"],
  [/auto eletric|eletrica automotiva/, "auto elétrica"], [/oficina|mecanic|reparo automotivo|conserto de (carro|auto)/, "oficina mecânica"], [/borrachar|pneu/, "borracharia"], [/funilaria|lanternagem/, "funilaria"], [/autopecas|pecas (de|para) (auto|carro)/, "autopeças"],
  [/vidrac|vidro/, "vidraçaria"], [/material de construcao|materiais de construcao/, "material de construção"], [/moveis/, "loja de móveis"], [/eletricista/, "eletricista"], [/encanador|hidraulic/, "encanador"], [/ar.condicionado/, "ar condicionado"], [/marcenar/, "marcenaria"], [/serralh/, "serralheria"],
  [/pizzaria/, "pizzaria"], [/hamburg/, "hamburgueria"], [/padaria|panificadora/, "padaria"], [/confeitaria/, "confeitaria"], [/sushi|japones/, "comida japonesa"], [/restaurante/, "restaurante"], [/supermercado|mercearia|mercado/, "supermercado"], [/acougue/, "açougue"], [/floricultura|florista/, "floricultura"], [/hotel/, "hotel"], [/pousada/, "pousada"],
  [/roupa|vestuario|moda|boutique/, "loja de roupas"], [/celular/, "conserto de celular"], [/informatica|computador/, "assistência técnica de informática"],
];
/** O que um cliente digitaria para achar uma empresa desta categoria. Sem correspondência, fica a própria categoria. */
export function termoDoCliente(categoria: string): string {
  const c = simples(categoria);
  return DIGITA.find(([r]) => r.test(c))?.[1] ?? categoria.toLowerCase().trim().slice(0, 100);
}
/** Outras buscas do mesmo ramo, para testar com um toque. */
export function outrasBuscas(categorias: string[], termo: string): string[] {
  const base = [...new Set(categorias.map(termoDoCliente))].filter(Boolean), t = termo.trim().toLowerCase();
  const ramo = Object.values(NICHOS).find((l) => l.includes(t)) ?? Object.values(NICHOS).find((l) => l.includes(base[0])) ?? [];
  return [...new Set([...base, ...ramo])].filter((x) => x !== t).slice(0, 6);
}
