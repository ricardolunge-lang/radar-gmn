// Prévia de site de uma empresa. Os dados viajam no próprio link, como no relatório do cliente. Nada é guardado e nada é cobrado.
import { simples } from "./analise";
import { lerEndereco } from "./externo";
import { urlMaps } from "./leads";

export const FOTOS = { imoveis: "Imóvel", hospedagem: "Piscina", saude: "Clínica", beleza: "Estética", barbearia: "Barbearia", comida: "Comida", auto: "Oficina", obra: "Marcenaria", pet: "Animais", escritorio: "Escritório", academia: "Academia", loja: "Loja", "": "Sem foto" } as const;
export type Foto = keyof typeof FOTOS;
export const CORES = { azul: "#1f4a7a", petroleo: "#0f5257", verde: "#2c5a34", vinho: "#7a2338", tijolo: "#a63d1f", ocre: "#805a0b", grafite: "#2a2d33" } as const;
export type Cor = keyof typeof CORES;
export type Letra = "elegante" | "forte" | "clara" | "cheia";
export type Previa = {
  v: 1; nome: string; cidade: string; endereco: string; tel: string; nota: number | null; avaliacoes: number; url: string;
  letra: Letra; foto: Foto; cor: Cor; titulo: string; texto: string; servicos: string[]; sobre: string; opinioes: string[]; quem: string;
};
/** O que se sabe da empresa na hora do clique. Só o nome é obrigatório. */
export type Origem = { nome: string; categoria?: string; nicho?: string; endereco?: string; cidade?: string; tel?: string | null; nota: number | null; avaliacoes: number; url?: string | null; servicos?: string[]; descricao?: string; opinioes?: { estrelas: number; texto?: string }[]; quem?: string };

type Ramo = { r: RegExp; letra: Letra; foto: Foto; cor: Cor; titulo: string; texto: string; servicos: string[] };
// {em} vira " em Barra Velha", ou nada quando a cidade não é conhecida; {nome} é o nome da empresa.
// O primeiro ramo que combina vale, então os mais específicos vêm antes.
const RAMOS: Ramo[] = [
  { r: /seguro/, letra: "clara", foto: "escritorio", cor: "azul", titulo: "Seguro certo para o que importa{em}", texto: "Conte o que você precisa proteger e receba as opções explicadas, sem letra miúda.", servicos: ["Seguro de carro", "Seguro de casa", "Seguro de vida", "Seguro para empresas"] },
  { r: /imobili|imove|corretor/, letra: "elegante", foto: "imoveis", cor: "petroleo", titulo: "Seu próximo endereço{em}", texto: "Diga o que você procura e visite só os imóveis que combinam com você.", servicos: ["Casas e apartamentos à venda", "Aluguel anual e de temporada", "Terrenos", "Avaliação do seu imóvel"] },
  { r: /barbear|barber/, letra: "forte", foto: "barbearia", cor: "tijolo", titulo: "Cabelo e barba no capricho{em}", texto: "Escolha o horário pelo WhatsApp e chegue na hora de sentar na cadeira.", servicos: ["Corte de cabelo", "Barba", "Corte e barba", "Acabamento"] },
  { r: /estetica automotiva|lava.?(rapido|jato|car)|lavacao/, letra: "forte", foto: "auto", cor: "azul", titulo: "Seu carro com cara de novo{em}", texto: "Marque pelo WhatsApp e saiba o preço e o prazo antes de deixar o carro.", servicos: ["Lavagem completa", "Polimento", "Higienização interna", "Proteção da pintura"] },
  { r: /automoveis|veiculos|concession|revenda de carro|seminovos|loja de carro/, letra: "forte", foto: "auto", cor: "grafite", titulo: "Seu próximo carro{em}", texto: "Diga o modelo e o valor que você procura e receba as opções pelo WhatsApp.", servicos: ["Carros seminovos", "Avaliação do seu usado", "Financiamento", "Consignação"] },
  { r: /oficina|mecanic|auto ?(eletric|center|pecas)|borrachar|pneu|funilaria|automotiv|bicicleta|bike/, letra: "forte", foto: "auto", cor: "grafite", titulo: "Conserto explicado antes de começar{em}", texto: "Você recebe o orçamento, entende o que precisa ser feito e só então decide.", servicos: ["Revisão", "Diagnóstico", "Troca de peças", "Orçamento pelo WhatsApp"] },
  { r: /pet shop|\bpet\b|veterinari|agropecuari|agricultura|\bracao\b|\bracoes\b|animais/, letra: "clara", foto: "pet", cor: "verde", titulo: "Tudo para o seu bicho viver bem{em}", texto: "Pergunte pelo WhatsApp se tem, quanto custa e se entrega aí.", servicos: ["Rações", "Medicamentos e cuidados", "Acessórios", "Entrega"] },
  { r: /dentist|odonto|dentari|ortodont/, letra: "clara", foto: "saude", cor: "petroleo", titulo: "Dentista para cuidar do seu sorriso{em}", texto: "Marque a avaliação pelo WhatsApp e saia sabendo o que fazer primeiro.", servicos: ["Limpeza e prevenção", "Clareamento", "Aparelho", "Implantes e próteses"] },
  { r: /estetic|esteticista|\bspa\b|depila|sobrancelha|massag/, letra: "elegante", foto: "beleza", cor: "vinho", titulo: "Um tempo para cuidar de você{em}", texto: "Conte o que você gostaria de melhorar e receba uma sugestão de tratamento.", servicos: ["Tratamentos faciais", "Tratamentos corporais", "Massagem", "Avaliação"] },
  { r: /salao|cabele|manicure|\bunhas?\b|beleza|\bnails?\b/, letra: "elegante", foto: "beleza", cor: "vinho", titulo: "Seu cabelo e suas unhas em boas mãos{em}", texto: "Veja o que combina com você e marque o horário pelo WhatsApp.", servicos: ["Corte e escova", "Coloração", "Unhas", "Penteado para eventos"] },
  { r: /medic|clinica|fisio|psicolog|nutri|quiropra|saude|oftalmo|dermato|pediatr|ginecolog|fonoaudio/, letra: "clara", foto: "saude", cor: "azul", titulo: "Atendimento com calma e atenção{em}", texto: "Marque sua consulta pelo WhatsApp e tire as dúvidas antes de vir.", servicos: ["Consultas", "Avaliação", "Acompanhamento", "Dúvidas sobre convênios"] },
  { r: /academia|fitness|pilates|crossfit|muscula|\bpersonal\b|studio de treino/, letra: "forte", foto: "academia", cor: "vinho", titulo: "Comece a treinar nesta semana{em}", texto: "Fale seu objetivo e marque uma aula para conhecer o espaço.", servicos: ["Musculação", "Aulas em grupo", "Treino orientado", "Aula experimental"] },
  { r: /hotel|pousada|hospeda|chale|camping|airbnb/, letra: "elegante", foto: "hospedagem", cor: "petroleo", titulo: "Seus dias de descanso{em}", texto: "Consulte as datas pelo WhatsApp e reserve direto com a gente.", servicos: ["Quartos", "Café da manhã", "Área de lazer", "Reserva direta"] },
  { r: /restaurante|pizz|hamburg|lanch|padaria|confeit|cafe|sushi|japones|\bbar\b|churrasc|acai|sorvet|marmit|petisc|gastro|comida/, letra: "cheia", foto: "comida", cor: "tijolo", titulo: "Hoje tem comida boa{em}", texto: "Veja o cardápio, faça o pedido ou reserve a mesa pelo WhatsApp.", servicos: ["Cardápio", "Pedido para entrega", "Retirada no local", "Reservas"] },
  { r: /advoga|advocacia|juridic|contab|contador|despachante|consultor|cartorio/, letra: "elegante", foto: "escritorio", cor: "azul", titulo: "Orientação clara para decidir{em}", texto: "Explique a sua situação e saiba quais são os próximos passos.", servicos: ["Primeira conversa", "Análise de documentos", "Acompanhamento", "Atendimento para empresas"] },
  { r: /marcen|moveis|constru|vidrac|vidro|serralh|eletricista|encanador|hidraul|pintor|pintura|refor|telhad|calha|gesso|ar.condicionado|refrigera|piscina|jardin|paisag|arquitet|engenh/, letra: "forte", foto: "obra", cor: "ocre", titulo: "Trabalho bem feito, do orçamento à entrega{em}", texto: "Conte o que você precisa pelo WhatsApp e receba o orçamento.", servicos: ["Orçamento sem compromisso", "Projeto sob medida", "Instalação", "Manutenção"] },
  { r: /loja|roupa|vestuario|moda|boutique|calcad|sapat|joalh|otica|presente|floricult|papelar|celular|informatica|mercado|farmac|drogar/, letra: "clara", foto: "loja", cor: "grafite", titulo: "Escolha de perto ou peça de casa{em}", texto: "Pergunte pelo WhatsApp o que tem na loja e separe antes de vir.", servicos: ["Novidades", "Mais procurados", "Reserva pelo WhatsApp", "Entrega"] },
];
const GERAL: Ramo = { r: /./, letra: "clara", foto: "", cor: "azul", titulo: "Fale direto com quem resolve{em}", texto: "Conte o que você precisa e receba a resposta pelo WhatsApp.", servicos: ["Atendimento", "Orçamento", "Serviços sob medida", "Tire suas dúvidas"] };
/** O nome diz mais que a categoria: há corretor de imóveis cadastrado como construtora. O nicho buscado fica por último, porque a busca traz gente de fora do ramo. */
export function ramoDe(o: Pick<Origem, "nome" | "categoria" | "nicho">): Ramo {
  for (const t of [o.nome, o.categoria, o.nicho]) { const s = simples(t ?? ""), r = s && RAMOS.find((x) => x.r.test(s)); if (r) return r; }
  return GERAL;
}
const LIM = { nome: 200, cidade: 100, endereco: 300, tel: 40, titulo: 120, texto: 300, servico: 80, sobre: 800, opiniao: 230, quem: 100 };
const SERVICOS = 8, OPINIOES = 3;
/** Corta na última palavra inteira. */
const curto = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
export function montarPrevia(o: Origem): Previa {
  const r = ramoDe(o), endereco = (o.endereco ?? "").slice(0, LIM.endereco), cidade = (o.cidade || lerEndereco(endereco).cidade).slice(0, LIM.cidade), nome = o.nome.trim().slice(0, LIM.nome);
  const lidos = [...new Set((o.servicos ?? []).map((s) => curto(s.trim(), LIM.servico)).filter(Boolean))];
  const canal = (s: string) => (contatoDe(o.tel ?? "").tipo === "fone" ? s.replace("pelo WhatsApp", "por telefone") : s); // fixo não recebe WhatsApp
  return {
    v: 1, nome, cidade, endereco, tel: (o.tel ?? "").slice(0, LIM.tel), nota: o.nota, avaliacoes: o.avaliacoes, url: urlMaps(o.url ?? ""),
    letra: r.letra, foto: r.foto, cor: r.cor, titulo: r.titulo.replace("{em}", cidade ? ` em ${cidade}` : "").slice(0, LIM.titulo), texto: canal(r.texto),
    servicos: lidos.length >= 3 ? lidos.slice(0, SERVICOS) : r.servicos.map(canal), sobre: curto((o.descricao ?? "").trim(), LIM.sobre),
    // só elogio de verdade, com texto; a leitura corta em 220 letras
    opinioes: (o.opinioes ?? []).filter((x) => x.estrelas === 5 && (x.texto ?? "").trim().length >= 25).slice(0, OPINIOES).map((x) => (x.texto!.length >= 220 ? curto(x.texto!, 215) : x.texto!.trim())), quem: (o.quem || "Braza Labz").slice(0, LIM.quem),
  };
}
const S = (x: unknown, m: number) => typeof x === "string" && x.length <= m;
const lista = (x: unknown, q: number, m: number) => Array.isArray(x) && x.length <= q && x.every((s) => S(s, m));
/** O link pode ser alterado por qualquer um, então tudo é conferido antes de aparecer. */
export function previaValida(x: unknown): x is Previa {
  const p = x as Previa;
  return !!p && p.v === 1 && S(p.nome, LIM.nome) && p.nome.length > 0 && S(p.cidade, LIM.cidade) && S(p.endereco, LIM.endereco) && S(p.tel, LIM.tel) && S(p.quem, LIM.quem) && S(p.titulo, LIM.titulo) && S(p.texto, LIM.texto) && S(p.sobre, LIM.sobre)
    && (p.nota === null || (typeof p.nota === "number" && p.nota >= 1 && p.nota <= 5)) && Number.isInteger(p.avaliacoes) && p.avaliacoes >= 0 && (p.url === "" || urlMaps(p.url) !== "")
    && ["elegante", "forte", "clara", "cheia"].includes(p.letra) && Object.hasOwn(FOTOS, p.foto) && Object.hasOwn(CORES, p.cor) && lista(p.servicos, SERVICOS, LIM.servico) && lista(p.opinioes, OPINIOES, LIM.opiniao);
}
/** Celular abre o WhatsApp; fixo só liga. */
export function contatoDe(tel: string): { tipo: "zap" | "fone" | ""; href: string } {
  const d = tel.replace(/\D/g, "").replace(/^0+/, ""), n = d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  if (n.length === 11 && n[2] === "9") return { tipo: "zap", href: `https://wa.me/55${n}` };
  return n.length === 10 ? { tipo: "fone", href: `tel:+55${n}` } : { tipo: "", href: "" };
}
export const recadoPrevia = (nome: string, quem: string, link: string) => `Oi, tudo bem? Sou o Ricardo, da ${quem}. Montei uma prévia de site para ${nome}, sem compromisso. Dá uma olhada: ${link}`;
export const LIMITES = { ...LIM, servicos: SERVICOS };
