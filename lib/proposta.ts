export type Proposta = {
  v: 1; id: string; nome: string; cidade: string; data: string; validade: string; quem: string; contato: string;
  problemas: string[]; entregas: string[]; tipo: "mensal" | "unico"; entrada: number; mensal: number; unico: number; aviso: string; obs: string;
  buscas: number; chamam: number; compram: number; ticket: number; // simulação; 0 = não mostrar
};
export const ENTREGAS = ["Correção completa do perfil no Google: categorias, descrição, horários e contatos", "Cadastro de todos os serviços ou produtos, com descrição", "4 postagens por mês, com foto e texto", "Respostas às avaliações dos clientes", "Mensagens prontas para pedir avaliações", "Fotos novas no perfil todo mês, enviadas pela empresa ou feitas em visita combinada", "Relatório mensal com o antes e depois"];
export const ENTREGA_SITE = "Site com os serviços, a cidade e botão de WhatsApp, com hospedagem e ajustes";
/** Conta aberta, com os números combinados com o cliente. */
export function simular(p: Pick<Proposta, "buscas" | "chamam" | "compram" | "ticket">) {
  if (!(p.buscas > 0 && p.chamam > 0 && p.compram > 0 && p.ticket > 0)) return null;
  const contatos = (p.buscas * p.chamam) / 100, clientes = (contatos * p.compram) / 100;
  return { contatos: Math.round(contatos), clientes: Math.round(clientes * 10) / 10, valor: Math.round(clientes * p.ticket) };
}
const N = (x: unknown) => typeof x === "number" && Number.isFinite(x) && x >= 0 && x < 1e9, S = (x: unknown, m: number) => typeof x === "string" && x.length <= m;
export function propostaValida(x: unknown): x is Proposta {
  const p = x as Proposta;
  return !!p && p.v === 1 && [p.id, p.nome, p.cidade, p.quem, p.contato, p.aviso].every((s) => S(s, 300)) && S(p.data, 10) && S(p.validade, 10) && S(p.obs, 2000) && ["mensal", "unico"].includes(p.tipo) && [p.entrada, p.mensal, p.unico, p.buscas, p.chamam, p.compram, p.ticket].every(N) && [p.problemas, p.entregas].every((l) => Array.isArray(l) && l.length <= 30 && l.every((s) => S(s, 400)));
}
