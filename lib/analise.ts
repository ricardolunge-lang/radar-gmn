// Tipos, regras de nota e textos da análise. Tudo aqui é função pura (roda no navegador e no servidor).
export type Area = "perfil" | "site" | "ia";
export type Status = "ok" | "parcial" | "ruim" | "conferir";
export type Item = {
  id: string;
  area: Area;
  titulo: string;
  peso: number;
  status: Status;
  achado: string; // o que foi encontrado (relatório de trabalho)
  acao: string; // como corrigir (relatório de trabalho)
  cliente: { titulo: string; causa: string }; // linguagem do cliente
  bom: string; // frase para "o que já está bom"
  manual?: boolean; // o Google não entrega esse dado: o Ricardo marca olhando o perfil
};
export type Candidato = { id: string; nome: string; endereco: string; categoria: string; achado?: import("./prospectar").Achado }; // achado: o que a lista do Google já mostra, quando a fonte entrega
export type Concorrente = { id: string; nome: string; nota: number | null; avaliacoes: number; proprio: boolean };
export type Perfil = {
  id: string; nome: string; categoria: string; tipo: string; endereco: string; rua: string; numero: string; cep: string; cidade: string;
  telefone: string | null; site: string | null; nota: number | null; avaliacoes: number; fotos: number | null;
  temHorario: boolean; aberto: boolean; ultimaAvaliacao: string | null; mapsUrl: string | null; lat: number | null; lng: number | null;
  semDono?: boolean; // só a extensão sabe
};
export type Resultado = {
  demo: boolean; perfil: Perfil; siteAnalisado: string | null; avisoSite: string | null;
  itens: Item[]; concorrentes: Concorrente[]; consulta: string | null; leitura?: import("./externo").Leitura;
};

export const AREAS: Record<Area, { nome: string; peso: number }> = {
  perfil: { nome: "Perfil no Google", peso: 50 },
  site: { nome: "Site", peso: 30 },
  ia: { nome: "Busca por IA", peso: 20 },
};
const VALOR = { ok: 1, parcial: 0.5, ruim: 0 } as const;

/** Item "conferir" fica fora da conta: o que não foi visto não tira nem dá ponto. */
export function notaArea(itens: Item[], area: Area): number | null {
  const v = itens.filter((i) => i.area === area && i.status !== "conferir");
  const total = v.reduce((s, i) => s + i.peso, 0);
  if (!total) return null;
  return Math.round((100 * v.reduce((s, i) => s + i.peso * VALOR[i.status as keyof typeof VALOR], 0)) / total);
}
export function notaGeral(itens: Item[]): number {
  let soma = 0, pesos = 0;
  for (const a of Object.keys(AREAS) as Area[]) {
    const n = notaArea(itens, a);
    if (n !== null) { soma += n * AREAS[a].peso; pesos += AREAS[a].peso; }
  }
  return pesos ? Math.round(soma / pesos) : 0;
}
/** Pontos perdidos, do maior para o menor. */
export function prioridades(itens: Item[]): Item[] {
  const perda = (i: Item) => i.peso * AREAS[i.area].peso * (i.status === "ruim" ? 1 : 0.5);
  return itens.filter((i) => i.status === "ruim" || i.status === "parcial").sort((a, b) => perda(b) - perda(a));
}

export const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const num = (n: number) => n.toFixed(1).replace(".", ",");
const REDES = /(^|\.)(instagram\.com|facebook\.com|fb\.com|wa\.me|whatsapp\.com|linktr\.ee|tiktok\.com|youtube\.com|beacons\.ai|bio\.link|linkbio\.co|bit\.ly)$/;
export function ehRede(url: string): boolean {
  try { return REDES.test(new URL(url).hostname.toLowerCase()); } catch { return false; }
}
export function mediana(v: number[]): number | null {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function itensPerfil(p: Perfil, concorrentes: Concorrente[]): Item[] {
  const out: Item[] = [];
  const add = (id: string, titulo: string, peso: number, status: Status, achado: string, acao: string, cTit: string, causa: string, bom: string, manual = false) =>
    out.push({ id, area: "perfil", titulo, peso, status, achado, acao, cliente: { titulo: cTit, causa }, bom, manual });

  if (!p.aberto) add("aberto", "Situação da empresa", 15, "ruim", "O Google mostra a empresa como fechada.", "Reabrir a empresa em Editar perfil > Horário de funcionamento.", "O Google diz que a empresa está fechada", "Quem encontra o perfil desiste antes de chamar.", "");

  const rede = p.site ? ehRede(p.site) : false;
  add("site-perfil", "Site no perfil", 10, !p.site ? "ruim" : rede ? "parcial" : "ok",
    !p.site ? "Nenhum site ligado ao perfil." : rede ? `O campo de site leva para uma rede social (${p.site}).` : `Site ligado: ${p.site}`,
    "Colocar um site próprio no campo Site do perfil, com serviços, cidade e botão de WhatsApp.",
    !p.site ? "Não há site no perfil" : "O perfil leva para uma rede social, não para um site",
    "Quem quer saber mais antes de comprar não encontra uma página da empresa e pode seguir para o concorrente.", "O perfil tem site ligado");

  const outros = concorrentes.filter((c) => !c.proprio);
  const med = outros.length >= 3 ? mediana(outros.map((c) => c.avaliacoes)) : null;
  const alvo = Math.max(med ?? 50, 10);
  const ref = med !== null && med >= 10 ? `metade dos ${outros.length} concorrentes comparados tem ${med} ou mais` : `referência usada: ${alvo}`;
  add("qtd-avaliacoes", "Quantidade de avaliações", 15, p.avaliacoes >= alvo ? "ok" : p.avaliacoes >= alvo / 2 ? "parcial" : "ruim",
    `${p.avaliacoes} ${p.avaliacoes === 1 ? "avaliação" : "avaliações"}; ${ref}.${p.avaliacoes < alvo ? ` Faltam ${alvo - p.avaliacoes}.` : ""}`,
    "Pedir avaliação a cada atendimento, mandando o link direto pelo WhatsApp.",
    `São ${p.avaliacoes} avaliações, e dá para ter mais`, "Entre duas empresas parecidas, muita gente escolhe a que tem mais opiniões de clientes.", `${p.avaliacoes} avaliações de clientes`);

  add("nota", "Nota média", 10, p.nota === null ? "ruim" : p.nota >= 4.5 ? "ok" : p.nota >= 4 ? "parcial" : "ruim",
    p.nota === null ? "Ainda não tem nota." : `Nota ${num(p.nota)}.`, "Responder as avaliações ruins com calma e aumentar o volume de avaliações de clientes satisfeitos.",
    p.nota === null ? "A empresa ainda não tem nota" : `A nota está em ${num(p.nota)}`, "A nota aparece ao lado do nome e pesa na decisão antes mesmo do clique.", p.nota === null ? "" : `Nota ${num(p.nota)} no Google`);

  const comNota = outros.filter((c) => c.nota !== null && c.avaliacoes >= 5).map((c) => c.nota!);
  if (p.nota !== null && comNota.length >= 3) {
    const media = Math.round((10 * comNota.reduce((a, b) => a + b, 0)) / comNota.length) / 10, dif = Math.round((p.nota - media) * 10) / 10;
    add("nota-concorrentes", "Nota comparada aos concorrentes", 6, dif >= 0 ? "ok" : dif >= -0.3 ? "parcial" : "ruim", `Nota ${num(p.nota)}; média de ${num(media)} em ${comNota.length} concorrentes.`,
      "Aumentar o volume de avaliações de clientes satisfeitos e tratar as críticas que se repetem.", `A nota está abaixo da média dos concorrentes, que é ${num(media)}`, "Na lista do Google, as notas aparecem uma embaixo da outra e a comparação é imediata.", "A nota acompanha ou supera a média dos concorrentes");
  }

  const dias = p.ultimaAvaliacao ? Math.floor((Date.now() - new Date(p.ultimaAvaliacao).getTime()) / 864e5) : null;
  if (p.avaliacoes > 0) add("avaliacao-recente", "Avaliação nos últimos 3 meses", 6, dias !== null && dias <= 90 ? "ok" : "conferir",
    dias !== null && dias <= 90 ? "Há avaliação recente." : "O Google só entrega 5 avaliações, e nenhuma é dos últimos 3 meses. Pode haver outra: ordene por Mais recentes no perfil.",
    "Criar rotina de pedir avaliação toda semana.", "Faz tempo que ninguém avalia", "Avaliações antigas deixam a dúvida se a empresa continua atendendo bem.", "Recebe avaliações recentes", !(dias !== null && dias <= 90));

  add("fotos", "Fotos", 10, p.fotos === null ? "conferir" : p.fotos >= 10 ? "ok" : p.fotos >= 5 ? "parcial" : "ruim",
    p.fotos === null ? "Veja se há 10 fotos ou mais, reais e recentes." : p.fotos >= 10 ? "10 fotos ou mais." : `${p.fotos} ${p.fotos === 1 ? "foto" : "fotos"}.`, "Subir fotos reais da fachada, equipe, ambiente e trabalhos feitos, e manter fotos novas todo mês.",
    p.fotos === 0 ? "O perfil não tem fotos" : "O perfil tem poucas fotos", "Sem ver o lugar e o trabalho, a pessoa fica insegura para escolher.", "O perfil tem boa quantidade de fotos", p.fotos === null);
  if (p.semDono !== undefined) add("dono", "Perfil com dono confirmado", 12, p.semDono ? "ruim" : "ok", p.semDono ? "O Maps mostra a opção de reivindicar a empresa." : "O Maps não oferece o perfil para reivindicar.", "Reivindicar o perfil com a conta do cliente e passar pela verificação do Google.",
    "O perfil ainda não tem um dono confirmado", "Sem dono, ninguém corrige as informações nem responde aos clientes.", "O perfil tem dono confirmado");
  add("horario", "Horário de funcionamento", 8, p.temHorario ? "ok" : "ruim", p.temHorario ? "Horário preenchido." : "Sem horário de funcionamento.", "Preencher os horários e também feriados.",
    "O horário não aparece", "A pessoa não sabe se pode ligar ou ir agora, e escolhe quem mostra que está aberto.", "Horário de funcionamento preenchido");
  add("telefone", "Telefone", 8, p.telefone ? "ok" : "ruim", p.telefone ? `Telefone: ${p.telefone}` : "Sem telefone.", "Cadastrar o telefone principal e, se possível, o WhatsApp.",
    "O perfil não tem telefone", "O botão Ligar não funciona, e o contato mais rápido se perde.", "Telefone no perfil");
  const generica = !p.categoria || ["establishment", "point_of_interest", "store", "service", ""].includes(p.tipo);
  add("categoria", "Categoria principal", 6, generica ? "ruim" : "ok", p.categoria ? `Categoria: ${p.categoria}${generica ? " (genérica)" : ""}` : "Sem categoria clara.", "Escolher como principal a categoria mais específica e completar com as secundárias.",
    "A categoria não explica o que a empresa faz", "O Google usa a categoria para decidir em quais buscas mostrar a empresa.", `Categoria definida: ${p.categoria}`);
  add("endereco", "Endereço completo", 4, p.rua && p.numero ? "ok" : p.rua ? "parcial" : "conferir",
    p.rua && p.numero ? p.endereco : p.rua ? `Endereço sem número: ${p.endereco}` : "Sem rua no perfil. É normal para quem só atende no cliente.", "Conferir rua, número e a posição do pino no mapa.",
    "O endereço está incompleto", "Dificulta para o cliente chegar.", "Endereço completo", !p.rua);
  const cheio = p.nome.length > 60 || p.nome.includes("|") || (p.nome.match(/ [-–] /g) ?? []).length > 1;
  add("nome", "Nome do perfil", 4, cheio ? "parcial" : "ok", cheio ? "O nome parece ter palavras-chave a mais." : "Nome limpo.", "Usar só o nome real da empresa. Palavra-chave no nome vai contra a regra do Google e pode suspender o perfil.",
    "O nome tem palavras a mais", "O Google pode punir perfis com nome diferente do nome real.", "Nome dentro da regra do Google");

  const man = (id: string, titulo: string, peso: number, onde: string, acao: string, c: string, causa: string, bom: string) => add(id, titulo, peso, "conferir", onde, acao, c, causa, bom, true);
  man("descricao", "Descrição da empresa", 6, "Olhe no perfil a parte Sobre, em \"Da empresa\".", "Escrever a descrição com o que faz, para quem, cidade e diferencial (até 750 letras).", "Falta um texto apresentando a empresa", "Perde a chance de explicar por que escolher essa empresa.", "Tem descrição da empresa");
  man("servicos", "Serviços ou produtos cadastrados", 6, "Olhe se há a aba Serviços ou Produtos.", "Cadastrar cada serviço com nome e descrição próprios.", "Os serviços não estão cadastrados", "O cliente não vê se a empresa faz o que ele precisa.", "Serviços cadastrados");
  man("postagens", "Postagem nos últimos 30 dias", 6, "Olhe a parte Atualizações, no fim do perfil.", "Publicar uma vez por semana, com foto real e botão de contato.", "O perfil está parado, sem postagens recentes", "Um perfil parado passa a impressão de empresa parada.", "Faz postagens com frequência");
  man("respostas", "Respostas às avaliações", 6, "Olhe se o dono responde as avaliações mais recentes.", "Responder todas, boas e ruins, em até 2 dias.", "Há avaliações sem resposta", "Quem lê percebe se a empresa dá atenção ao cliente.", "Responde os clientes");
  man("capa", "Logo e capa", 4, "Olhe se há logo e uma foto de capa boa.", "Subir a logo e uma capa bonita da fachada ou do trabalho.", "Falta logo ou uma boa foto de capa", "É a primeira imagem que a pessoa vê.", "Logo e capa bem escolhidas");
  man("secundarias", "Categorias secundárias", 4, "No perfil do cliente, veja em Editar perfil. De fora, use uma extensão que mostre as categorias.", "Adicionar as categorias dos outros serviços reais da empresa.", "Faltam categorias para os outros serviços", "A empresa deixa de aparecer em buscas por serviços que ela também faz.", "Outros serviços também têm categoria");
  man("redes-perfil", "Redes sociais no perfil", 3, "Olhe se aparecem os ícones das redes, em Perfis.", "Adicionar os links das redes em Editar perfil > Contato.", "As redes sociais não estão ligadas ao perfil", "O cliente não encontra com facilidade o trabalho mostrado no Instagram.", "Redes sociais ligadas ao perfil");
  man("feriados", "Horário de feriados", 3, "Olhe se os próximos feriados têm horário informado.", "Preencher em Horário especial.", "O horário dos feriados não foi informado", "Perto de feriados, o cliente fica sem saber se a empresa vai abrir.", "Horário de feriados informado");
  return out;
}
