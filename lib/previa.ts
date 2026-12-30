// Prévia de site de uma empresa. Os dados viajam no próprio link, como no relatório do cliente. Nada é guardado e nada é cobrado.
import { simples } from "./analise";
import { lerEndereco } from "./externo";
import { urlMaps } from "./leads";

export const FOTOS = { imoveis: "Imóveis", hospedagem: "Hospedagem", saude: "Clínica", dente: "Dentista", beleza: "Estética", cabelo: "Salão", barbearia: "Barbearia", comida: "Comida", auto: "Carros", obra: "Marcenaria", pet: "Animais", escritorio: "Escritório", academia: "Academia", loja: "Loja", "": "Geral" } as const;
export type Foto = keyof typeof FOTOS;
/** Arquivos de public/previa. A primeira foto de cada lista é a que melhor abre um site. */
export const ALBUM: Record<Foto, string[]> = {
  imoveis: ["imoveis-a", "imoveis-c", "imoveis", "imoveis-d"], hospedagem: ["hospedagem-b", "hospedagem-a", "hospedagem-c", "hospedagem"], saude: ["saude-a", "saude", "saude-b", "saude-c"], dente: ["dente-b", "dente-c", "dente-a", "saude"],
  beleza: ["beleza-a", "beleza-b", "beleza-c", "beleza"], cabelo: ["cabelo-c", "cabelo-a", "cabelo-b", "beleza"], barbearia: ["barbearia-b", "barbearia-a", "barbearia", "barbearia-c"], comida: ["comida-b", "comida-a", "comida-c", "comida"],
  auto: ["auto-a", "auto-b", "auto-c", "auto"], obra: ["obra", "obra-b", "obra-c", "obra-a"], pet: ["pet-b", "pet-c", "pet-a", "pet"], escritorio: ["escritorio-c", "escritorio-a", "escritorio-b", "escritorio"],
  academia: ["academia-a", "academia-c", "academia-b", "academia"], loja: ["loja-c", "loja-b", "loja-a", "loja"], "": ["escritorio-b", "escritorio-a", "escritorio-c", "escritorio"],
};
export const CORES = { azul: "#1f4a7a", royal: "#1d4ed8", petroleo: "#0f5257", verde: "#2c5a34", vinho: "#7a2338", vermelho: "#c2201b", tijolo: "#a63d1f", ocre: "#805a0b", bronze: "#86643f", grafite: "#2a2d33" } as const;
export type Cor = keyof typeof CORES;
/** Seis sites desenhados por inteiro e o livre, montado com as partes de PECAS. */
export const ESTILOS = { moldura: "Moldura", noturno: "Noturno", impacto: "Impacto", galeria: "Galeria", mosaico: "Mosaico", atelie: "Ateliê", livre: "Montado" } as const;
export type Estilo = keyof typeof ESTILOS;
/** Partes do site montado, na ordem em que vão no link. Qualquer uma combina com qualquer outra. */
export const PECAS = {
  tema: { brisa: "Brisa", noite: "Noite", cartaz: "Cartaz", branco: "Branco", macio: "Macio", quintal: "Quintal", revista: "Revista", neon: "Néon", tinta: "Cor inteira", jornal: "Jornal" },
  abre: { frase: "Letra com foto no meio", metade: "Metade foto", janela: "Foto larga embaixo", cartao: "Cartão sobre a foto", colunas: "Quatro colunas", letreiro: "Nome gigante", capa: "Capa de revista", leque: "Leque de fotos" },
  servicos: { tabela: "Tabela", cartoes: "Cartões com foto", trilho: "Fila que desliza", abas: "Lista que troca a foto", texto: "Texto corrido", grade: "Grade", painel: "Painel de cor" },
  sobre: { lado: "Foto ao lado", citacao: "Faixa com letra grande", numero: "Nota em destaque", janela: "Cartão sobre a foto" },
  opinioes: { colunas: "Colunas", grande: "Uma grande", cartoes: "Cartões" },
  fim: { faixa: "Faixa de cor", dupla: "Foto e dados", numero: "Telefone gigante", foto: "Cartão sobre a foto" },
} as const;
export type Parte = keyof typeof PECAS;
export const PARTES = Object.keys(PECAS) as Parte[];
export type Previa = {
  v: 1; nome: string; cidade: string; endereco: string; tel: string; nota: number | null; avaliacoes: number; url: string;
  /** Links enviados antes dos seis estilos não têm estes três campos: ver completa(). */
  estilo?: Estilo; capa?: number; frase?: string;
  /** Uma escolha para cada parte de PECAS. Só o site montado usa. */
  pecas?: string[];
  foto: Foto; cor: Cor; titulo: string; texto: string; servicos: string[]; sobre: string; opinioes: string[]; quem: string;
};
/** O que se sabe da empresa na hora do clique. Só o nome é obrigatório. */
export type Origem = { nome: string; categoria?: string; nicho?: string; endereco?: string; cidade?: string; tel?: string | null; nota: number | null; avaliacoes: number; url?: string | null; servicos?: string[]; descricao?: string; opinioes?: { estrelas: number; texto?: string }[]; quem?: string };

type Ramo = { r: RegExp; foto: Foto; cores: Cor[]; estilos: Estilo[]; temas: string[]; titulos: string[]; texto: string; frase: string; servicos: string[] };
// {em} vira " em Barra Velha", ou nada quando a cidade não é conhecida.
// O primeiro ramo que combina vale, então os mais específicos vêm antes. Estilos, cores e títulos são sorteados pelo nome da empresa.
const RAMOS: Ramo[] = [
  { r: /seguro/, foto: "escritorio", cores: ["azul", "petroleo", "grafite"], estilos: ["mosaico", "galeria", "moldura"], temas: ["branco", "macio", "brisa", "revista"], titulos: ["Seguro certo para o que importa{em}", "Proteção sem letra miúda{em}"], texto: "Conte o que você precisa proteger e receba as opções explicadas, uma a uma.", frase: "Um bom seguro começa com alguém que explica o que está coberto, o que não está e quanto custa.", servicos: ["Seguro de carro", "Seguro de casa", "Seguro de vida", "Seguro para empresas"] },
  { r: /imobili|imove|corretor/, foto: "imoveis", cores: ["bronze", "petroleo", "grafite"], estilos: ["noturno", "galeria", "moldura"], temas: ["noite", "revista", "brisa", "branco", "tinta"], titulos: ["Seu próximo endereço{em}", "Morar bem{em}"], texto: "Diga o que você procura e visite só os imóveis que combinam com você.", frase: "Escolher um imóvel é escolher a luz da manhã, o caminho de casa e o silêncio no fim do dia.", servicos: ["Casas e apartamentos à venda", "Aluguel anual e de temporada", "Terrenos", "Avaliação do seu imóvel"] },
  { r: /barbear|barber/, foto: "barbearia", cores: ["tijolo", "bronze", "grafite"], estilos: ["impacto", "noturno", "galeria"], temas: ["cartaz", "jornal", "noite", "neon"], titulos: ["Cabelo e barba no capricho{em}", "Sente, relaxe, saia pronto{em}"], texto: "Escolha o horário pelo WhatsApp e chegue na hora de sentar na cadeira.", frase: "Navalha afiada, toalha quente e tempo para fazer direito.", servicos: ["Corte de cabelo", "Barba", "Corte e barba", "Acabamento"] },
  { r: /estetica automotiva|lava.?(rapido|jato|car)|lavacao/, foto: "auto", cores: ["royal", "vermelho", "grafite"], estilos: ["impacto", "noturno", "mosaico"], temas: ["neon", "cartaz", "jornal", "macio"], titulos: ["Brilho de carro novo{em}", "Seu carro como novo{em}"], texto: "Marque pelo WhatsApp e saiba o preço e o prazo antes de deixar o carro.", frase: "Cada carro sai daqui limpo por fora, por dentro e nos cantos que ninguém olha.", servicos: ["Lavagem completa", "Polimento", "Higienização interna", "Proteção da pintura"] },
  { r: /automoveis|veiculos|concession|revenda de carro|seminovos|loja de carro/, foto: "auto", cores: ["vermelho", "grafite", "royal"], estilos: ["impacto", "noturno", "galeria"], temas: ["neon", "cartaz", "noite", "branco"], titulos: ["Seu próximo carro{em}", "Troque de carro sem susto{em}"], texto: "Diga o modelo e o valor que você procura e receba as opções pelo WhatsApp.", frase: "Carro bom é o que você conhece por inteiro antes de assinar.", servicos: ["Carros seminovos", "Avaliação do seu usado", "Financiamento", "Consignação"] },
  { r: /oficina|mecanic|auto ?(eletric|center|pecas)|borrachar|pneu|funilaria|automotiv|bicicleta|bike/, foto: "auto", cores: ["vermelho", "royal", "ocre"], estilos: ["impacto", "mosaico", "noturno"], temas: ["jornal", "cartaz", "neon", "macio"], titulos: ["Conserto sem surpresa{em}", "Pronto para a estrada{em}"], texto: "Você recebe o orçamento, entende o que precisa ser feito e só então decide.", frase: "Primeiro o diagnóstico, depois o orçamento e só então a chave na mão.", servicos: ["Revisão", "Diagnóstico", "Troca de peças", "Orçamento pelo WhatsApp"] },
  { r: /pet shop|\bpet\b|veterinari|agropecuari|agricultura|\bracao\b|\bracoes\b|animais/, foto: "pet", cores: ["tijolo", "verde", "royal"], estilos: ["mosaico", "atelie", "impacto"], temas: ["macio", "quintal", "tinta", "jornal"], titulos: ["Seu bicho bem cuidado{em}", "Tudo para quem late, mia e cisca{em}"], texto: "Pergunte pelo WhatsApp se tem, quanto custa e se entrega aí.", frase: "Quem tem bicho em casa sabe: cuidar bem dele é cuidar da família.", servicos: ["Rações", "Medicamentos e cuidados", "Acessórios", "Entrega"] },
  { r: /dentist|odonto|dentari|ortodont/, foto: "dente", cores: ["petroleo", "royal", "azul"], estilos: ["mosaico", "moldura", "galeria"], temas: ["macio", "branco", "brisa", "tinta"], titulos: ["Sorria com vontade{em}", "O seu sorriso, bem cuidado{em}"], texto: "Marque a avaliação pelo WhatsApp e saia sabendo o que fazer primeiro.", frase: "Um bom tratamento começa com escuta, explicação clara e nenhuma pressa.", servicos: ["Limpeza e prevenção", "Clareamento", "Aparelho", "Implantes e próteses"] },
  { r: /estetic|esteticista|\bspa\b|depila|sobrancelha|massag/, foto: "beleza", cores: ["vinho", "bronze", "petroleo"], estilos: ["moldura", "atelie", "noturno"], temas: ["brisa", "quintal", "revista", "noite", "tinta"], titulos: ["Um tempo só para você{em}", "Volte para o que faz bem{em}"], texto: "Conte o que você gostaria de melhorar e receba uma sugestão de tratamento.", frase: "Cuidar da pele também é respirar fundo, desligar o telefone e deixar alguém cuidar de você.", servicos: ["Tratamentos faciais", "Tratamentos corporais", "Massagem", "Avaliação"] },
  { r: /salao|cabele|manicure|\bunhas?\b|beleza|\bnails?\b/, foto: "cabelo", cores: ["bronze", "vinho", "grafite"], estilos: ["atelie", "moldura", "galeria"], temas: ["revista", "quintal", "brisa", "tinta"], titulos: ["Seu cabelo em boas mãos{em}", "Saia daqui se gostando mais{em}"], texto: "Veja o que combina com você e marque o horário pelo WhatsApp.", frase: "O corte certo é aquele que continua bonito quando você acorda no dia seguinte.", servicos: ["Corte e escova", "Coloração", "Unhas", "Penteado para eventos"] },
  { r: /medic|clinica|fisio|psicolog|nutri|quiropra|saude|oftalmo|dermato|pediatr|ginecolog|fonoaudio/, foto: "saude", cores: ["azul", "petroleo", "bronze"], estilos: ["moldura", "mosaico", "galeria"], temas: ["brisa", "branco", "macio", "revista"], titulos: ["Cuidado com calma e atenção{em}", "Saúde começa por ser ouvido{em}"], texto: "Marque sua consulta pelo WhatsApp e tire as dúvidas antes de vir.", frase: "Antes do exame vem a conversa. É nela que o cuidado começa.", servicos: ["Consultas", "Avaliação", "Acompanhamento", "Dúvidas sobre convênios"] },
  { r: /academia|fitness|pilates|crossfit|muscula|\bpersonal\b|studio de treino/, foto: "academia", cores: ["vermelho", "royal", "tijolo"], estilos: ["impacto", "noturno", "mosaico"], temas: ["jornal", "cartaz", "neon", "tinta"], titulos: ["Comece nesta semana{em}", "Mais forte a cada treino{em}"], texto: "Fale seu objetivo e marque uma aula para conhecer o espaço.", frase: "O treino mais difícil é o primeiro. Os outros você faz porque já viu que consegue.", servicos: ["Musculação", "Aulas em grupo", "Treino orientado", "Aula experimental"] },
  { r: /hotel|pousada|hospeda|chale|camping|airbnb/, foto: "hospedagem", cores: ["petroleo", "bronze", "azul"], estilos: ["noturno", "moldura", "atelie"], temas: ["revista", "noite", "quintal", "brisa"], titulos: ["Seus dias de descanso{em}", "Acorde sem despertador{em}"], texto: "Consulte as datas pelo WhatsApp e reserve direto com a gente.", frase: "Deixe a mala no quarto, tire o sapato e só pense no que fazer depois do café.", servicos: ["Quartos", "Café da manhã", "Área de lazer", "Reserva direta"] },
  { r: /restaurante|pizz|hamburg|lanch|padaria|confeit|cafe|sushi|japones|\bbar\b|churrasc|acai|sorvet|marmit|petisc|gastro|comida/, foto: "comida", cores: ["tijolo", "vinho", "verde"], estilos: ["atelie", "noturno", "impacto"], temas: ["quintal", "tinta", "noite", "jornal", "revista"], titulos: ["Hoje tem comida boa{em}", "A mesa está posta{em}"], texto: "Veja o cardápio, faça o pedido ou reserve a mesa pelo WhatsApp.", frase: "Fogo aceso, ingrediente fresco e gente boa em volta da mesa.", servicos: ["Cardápio", "Pedido para entrega", "Retirada no local", "Reservas"] },
  { r: /advoga|advocacia|juridic|contab|contador|despachante|consultor|cartorio/, foto: "escritorio", cores: ["grafite", "azul", "bronze"], estilos: ["noturno", "galeria", "moldura"], temas: ["noite", "revista", "branco", "tinta"], titulos: ["Clareza para decidir{em}", "Orientação do começo ao fim{em}"], texto: "Explique a sua situação e saiba quais são os próximos passos.", frase: "Uma boa orientação troca a dúvida por um próximo passo claro.", servicos: ["Primeira conversa", "Análise de documentos", "Acompanhamento", "Atendimento para empresas"] },
  { r: /marcen|moveis|constru|vidrac|vidro|serralh|eletricista|encanador|hidraul|pintor|pintura|refor|telhad|calha|gesso|ar.condicionado|refrigera|piscina|jardin|paisag|arquitet|engenh/, foto: "obra", cores: ["ocre", "tijolo", "verde"], estilos: ["galeria", "impacto", "atelie"], temas: ["branco", "jornal", "quintal", "cartaz"], titulos: ["Bem feito, do início à entrega{em}", "Feito sob medida{em}"], texto: "Conte o que você precisa pelo WhatsApp e receba o orçamento.", frase: "Medir duas vezes, cortar uma e só entregar quando estiver do jeito combinado.", servicos: ["Orçamento sem compromisso", "Projeto sob medida", "Instalação", "Manutenção"] },
  { r: /loja|roupa|vestuario|moda|boutique|calcad|sapat|joalh|otica|presente|floricult|papelar|celular|informatica|mercado|farmac|drogar/, foto: "loja", cores: ["grafite", "vinho", "tijolo"], estilos: ["galeria", "atelie", "mosaico"], temas: ["revista", "branco", "tinta", "macio"], titulos: ["Escolha de perto{em}", "Coisas boas, perto de casa{em}"], texto: "Pergunte pelo WhatsApp o que tem na loja e separe antes de vir.", frase: "Entre sem pressa, veja de perto e leve só o que você gostou de verdade.", servicos: ["Novidades", "Mais procurados", "Reserva pelo WhatsApp", "Entrega"] },
];
const GERAL: Ramo = { r: /./, foto: "", cores: ["azul", "petroleo", "grafite"], estilos: ["galeria", "mosaico", "moldura"], temas: ["branco", "macio", "brisa", "tinta", "revista"], titulos: ["Fale com quem resolve{em}", "Trabalho sério, conversa simples{em}"], texto: "Conte o que você precisa e receba a resposta pelo WhatsApp.", frase: "Você fala direto com quem faz o trabalho, do primeiro contato até a entrega.", servicos: ["Atendimento", "Orçamento", "Serviços sob medida", "Tire suas dúvidas"] };
/** O nome diz mais que a categoria: há corretor de imóveis cadastrado como construtora. O nicho buscado fica por último, porque a busca traz gente de fora do ramo. */
export function ramoDe(o: Pick<Origem, "nome" | "categoria" | "nicho">): Ramo {
  for (const t of [o.nome, o.categoria, o.nicho]) { const s = simples(t ?? ""), r = s && RAMOS.find((x) => x.r.test(s)); if (r) return r; }
  return GERAL;
}
const LIM = { nome: 200, cidade: 100, endereco: 300, tel: 40, titulo: 120, texto: 300, frase: 220, servico: 80, sobre: 800, opiniao: 230, quem: 100 };
const SERVICOS = 8, OPINIOES = 3;
/** Corta na última palavra inteira. */
const curto = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
/** Número fixo para cada nome: a mesma empresa abre sempre com o mesmo visual. */
function sorte(s: string): number { let h = 2166136261; for (const c of simples(s)) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; }
const tira = <T,>(l: readonly T[], semente: string): T => l[sorte(semente) % l.length];
type Dados = Pick<Previa, "nome" | "nota" | "avaliacoes" | "servicos" | "sobre" | "opinioes" | "tel">;
/** Escolhe as partes que servem para o que se sabe da empresa. A vez muda a escolha: 0 é o visual fixo dela, 1 em diante são as trocas. */
export function sortearPecas(p: Dados, foto: Foto, vez = 0): string[] {
  const r = RAMOS.find((x) => x.foto === foto && x.r.test(simples(p.nome))) ?? RAMOS.find((x) => x.foto === foto) ?? GERAL, s = (parte: string) => `${p.nome} ${parte} ${vez}`;
  const muitos = p.servicos.length > 5, longos = p.servicos.some((x) => x.length > 34), boa = p.nota !== null && p.nota >= 4 && p.avaliacoes >= 5;
  const abre = Object.keys(PECAS.abre).filter((x) => x !== "letreiro" || p.nome.length <= 24);
  // lista comprida pede linhas; pouca coisa e nome curto pedem foto
  const servicos = muitos ? ["tabela", "abas", "grade", "painel"] : longos ? ["tabela", "cartoes", "trilho", "abas", "painel"] : Object.keys(PECAS.servicos);
  const sobre = [...(p.sobre.length > 320 ? ["lado", "janela"] : ["lado", "citacao", "janela"]), ...(boa ? ["numero", "numero"] : [])];
  const opinioes = p.opinioes.length === 1 ? ["grande"] : p.opinioes.some((x) => x.length > 150) ? ["colunas", "cartoes"] : Object.keys(PECAS.opinioes);
  const fim = Object.keys(PECAS.fim).filter((x) => x !== "numero" || contatoDe(p.tel).href);
  // nas trocas, tema e abertura andam em fila para nunca repetir em seguida, e a cada três o tema sai do ramo
  const temas = vez % 3 === 2 ? Object.keys(PECAS.tema).filter((x) => !r.temas.includes(x)) : r.temas, roda = (l: string[], passo: number) => l[(sorte(`${p.nome} fila`) + passo) % l.length];
  return [vez ? roda(temas, vez - Math.floor(vez / 3)) : tira(temas, s("tema")), vez ? roda(abre, vez) : tira(abre, s("abre")), tira(servicos, s("servicos")), tira(sobre, s("sobre")), tira(opinioes, s("opinioes")), tira(fim, s("fim"))];
}
/** O que muda a cada toque em Outro layout. */
export function outroLayout(p: Previa, vez: number): Pick<Previa, "estilo" | "pecas" | "cor" | "capa"> {
  const r = RAMOS.find((x) => x.foto === p.foto) ?? GERAL;
  return { estilo: "livre", pecas: sortearPecas(p, p.foto, vez), cor: r.cores[vez % r.cores.length], capa: vez % ALBUM[p.foto].length };
}
const pecasValidas = (x: unknown): x is string[] => Array.isArray(x) && x.length === PARTES.length && PARTES.every((k, i) => typeof x[i] === "string" && Object.hasOwn(PECAS[k], x[i]));
/** De cada cinco empresas, quatro recebem um site montado e uma recebe um dos seis prontos. */
const visual = (nome: string, r: Ramo) => { const estilo: Estilo = sorte(`${nome} tipo`) % 5 ? "livre" : tira(r.estilos, `${nome} estilo`);
  // o noturno pede a foto mais escura
  return { estilo, cor: tira(r.cores, `${nome} cor`), titulo: tira(r.titulos, `${nome} titulo`), capa: estilo === "noturno" ? 0 : sorte(`${nome} capa`) % 2 }; };
/** contatoDe diz se o número recebe WhatsApp; fixo não recebe. */
const canalDe = (tel: string) => (s: string) => (contatoDe(tel).tipo === "fone" ? s.replace("pelo WhatsApp", "por telefone") : s);
export function montarPrevia(o: Origem): Previa {
  const r = ramoDe(o), endereco = (o.endereco ?? "").slice(0, LIM.endereco), cidade = (o.cidade || lerEndereco(endereco).cidade).slice(0, LIM.cidade), nome = o.nome.trim().slice(0, LIM.nome);
  const lidos = [...new Set((o.servicos ?? []).map((s) => curto(s.trim(), LIM.servico)).filter(Boolean))], canal = canalDe(o.tel ?? ""), v = visual(nome, r);
  const p: Previa = {
    v: 1, nome, cidade, endereco, tel: (o.tel ?? "").slice(0, LIM.tel), nota: o.nota, avaliacoes: o.avaliacoes, url: urlMaps(o.url ?? ""),
    estilo: v.estilo, capa: v.capa, foto: r.foto, cor: v.cor, titulo: v.titulo.replace("{em}", cidade ? ` em ${cidade}` : "").slice(0, LIM.titulo), texto: canal(r.texto), frase: r.frase,
    servicos: lidos.length >= 3 ? lidos.slice(0, SERVICOS) : r.servicos.map(canal), sobre: curto((o.descricao ?? "").trim(), LIM.sobre),
    // só elogio de verdade, com texto; a leitura corta em 220 letras
    opinioes: (o.opinioes ?? []).filter((x) => x.estrelas === 5 && (x.texto ?? "").trim().length >= 25).slice(0, OPINIOES).map((x) => (x.texto!.length >= 220 ? curto(x.texto!, 215) : x.texto!.trim())), quem: (o.quem || "Braza Labz").slice(0, LIM.quem),
  };
  return { ...p, pecas: sortearPecas(p, r.foto) };
}
/** Preenche o que falta em links antigos, que assim já abrem no visual novo. */
export function completa(p: Previa): Required<Previa> {
  const r = RAMOS.find((x) => x.foto === p.foto) ?? GERAL, v = visual(p.nome, r);
  return { ...p, estilo: p.estilo ?? v.estilo, capa: p.capa ?? v.capa, frase: p.frase ?? r.frase, pecas: p.pecas ?? sortearPecas(p, p.foto) };
}
/** O fim do título ganha destaque: a cidade ou, sem ela, as duas últimas palavras. */
export function partirTitulo(titulo: string, cidade: string): [string, string] {
  const fim = cidade && titulo.endsWith(` em ${cidade}`) ? `em ${cidade}` : titulo.trim().split(/\s+/).slice(-2).join(" ");
  return [titulo.trim().slice(0, -fim.length).trim(), fim];
}
const S = (x: unknown, m: number) => typeof x === "string" && x.length <= m;
const lista = (x: unknown, q: number, m: number) => Array.isArray(x) && x.length <= q && x.every((s) => S(s, m));
/** O link pode ser alterado por qualquer um, então tudo é conferido antes de aparecer. */
export function previaValida(x: unknown): x is Previa {
  const p = x as Previa;
  return !!p && p.v === 1 && S(p.nome, LIM.nome) && p.nome.length > 0 && S(p.cidade, LIM.cidade) && S(p.endereco, LIM.endereco) && S(p.tel, LIM.tel) && S(p.quem, LIM.quem) && S(p.titulo, LIM.titulo) && S(p.texto, LIM.texto) && S(p.sobre, LIM.sobre)
    && (p.nota === null || (typeof p.nota === "number" && p.nota >= 1 && p.nota <= 5)) && Number.isInteger(p.avaliacoes) && p.avaliacoes >= 0 && (p.url === "" || urlMaps(p.url) !== "")
    && (p.estilo === undefined || Object.hasOwn(ESTILOS, p.estilo)) && (p.capa === undefined || (Number.isInteger(p.capa) && p.capa >= 0 && p.capa < 4)) && (p.frase === undefined || S(p.frase, LIM.frase)) && (p.pecas === undefined || pecasValidas(p.pecas)) && Object.hasOwn(FOTOS, p.foto) && Object.hasOwn(CORES, p.cor) && lista(p.servicos, SERVICOS, LIM.servico) && lista(p.opinioes, OPINIOES, LIM.opiniao);
}
/** Celular abre o WhatsApp; fixo só liga. */
export function contatoDe(tel: string): { tipo: "zap" | "fone" | ""; href: string } {
  const d = tel.replace(/\D/g, "").replace(/^0+/, ""), n = d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  if (n.length === 11 && n[2] === "9") return { tipo: "zap", href: `https://wa.me/55${n}` };
  return n.length === 10 ? { tipo: "fone", href: `tel:+55${n}` } : { tipo: "", href: "" };
}
export const recadoPrevia = (nome: string, quem: string, link: string) => `Oi, tudo bem? Sou o Ricardo, da ${quem}. Montei uma prévia de site para ${nome}, sem compromisso. Dá uma olhada: ${link}`;
export const LIMITES = { ...LIM, servicos: SERVICOS };
