import type { Empresa } from "./quadro";
export type Modelo = { t: string; texto: string };
/** Textos prontos para cada cartão. O que está entre colchetes o Ricardo completa com o cliente. */
export function modelos(id: string, e: Empresa): Modelo[] {
  const nome = e.nome, cid = e.cidade || "[cidade]", cat = e.agora.categoria || "[serviço principal]", c = cat.toLowerCase();
  const tel = (e.tel ?? "").replace(/\D/g, "").replace(/^0+/, ""), wa = tel.length >= 10 ? `https://wa.me/${tel.length <= 11 ? "55" : ""}${tel}` : "https://wa.me/55[DDD e número]";
  const pedir: Modelo[] = [
    { t: "Pedido de avaliação", texto: `Oi, [nome]! Aqui é da ${nome}. Obrigado por escolher a gente. Se puder, conta no Google como foi o atendimento? Leva um minuto e ajuda muito: [link de avaliação]` },
    { t: "Lembrete, 3 dias depois", texto: `Oi, [nome]! Passando para lembrar da avaliação da ${nome}. Se tiver um tempinho, o link é este: [link de avaliação]. Obrigado!` }];
  const M: Record<string, Modelo[]> = {
    "qtd-avaliacoes": pedir, "avaliacao-recente": pedir, "nota-concorrentes": pedir,
    ritmo: pedir, negativas: [{ t: "Resposta para crítica", texto: `Oi, [nome]. Sentimos muito pela sua experiência com [o problema]. Isso não é o que queremos para quem vem até a ${nome}. Pode chamar a gente em ${e.tel || "[telefone]"} e falar com [responsável]? Queremos resolver com você.` }],
    respostas: [
      { t: "Avaliação boa", texto: `Oi, [nome]! Que bom saber que você gostou de [o que a pessoa citou]. Obrigado por contar. Quando precisar, a equipe da ${nome} está aqui.` },
      { t: "Só estrelas, sem texto", texto: `Oi, [nome]! Obrigado pela avaliação. Foi um prazer atender você na ${nome}.` },
      { t: "Avaliação ruim", texto: `Oi, [nome]. Sentimos muito pela sua experiência com [o problema]. Queremos entender e resolver. Pode chamar a gente em [telefone] e falar com [responsável]?` }],
    nota: [{ t: "Resposta para crítica", texto: `Oi, [nome]. Sentimos muito pelo que aconteceu. Já conversamos com a equipe sobre [o problema]. Queremos resolver com você: chame em [telefone] e fale com [responsável].` }],
    descricao: [{ t: "Descrição do perfil", texto: `A ${nome} é [${c}] em ${cid}, com atendimento para [tipo de cliente]. Trabalhamos com [serviço 1], [serviço 2] e [serviço 3].\n\nNosso diferencial é [o que a empresa faz de diferente]. Atendemos em [bairros ou cidades].\n\nFale com a nossa equipe para tirar dúvidas ou marcar um horário.` },
      { t: "Perguntas para o cliente", texto: `Oi! Para escrever a apresentação da ${nome} no Google, me responde por áudio mesmo:\n1. O que vocês mais vendem?\n2. Quem é o cliente de vocês?\n3. Em quais bairros e cidades atendem?\n4. Por que o cliente escolhe vocês?\n5. Há quanto tempo a empresa existe?` }],
    servicos: [{ t: "Descrição de um serviço", texto: `[Nome do serviço] em ${cid}. Indicado para [quem precisa]. Funciona assim: [etapas em uma frase]. Fale com a ${nome} para saber valores e horários.` },
      { t: "Pedido da lista ao cliente", texto: `Oi! Vou cadastrar os serviços da ${nome} no Google. Me manda a lista de tudo o que vocês fazem, mesmo o que parece óbvio, e me diz quais quer vender mais?` }],
    postagens: [
      { t: "Semana 1, serviço", texto: `Você sabia que a ${nome} faz [serviço] em ${cid}? É indicado para [quem precisa]. Chame a gente e tire suas dúvidas.` },
      { t: "Semana 2, dúvida comum", texto: `Uma pergunta que ouvimos muito: [pergunta do cliente]? A resposta é [resposta curta e direta]. Ficou com outra dúvida? Fale com a nossa equipe.` },
      { t: "Semana 3, trabalho feito", texto: `Este foi [trabalho ou atendimento], feito em [bairro], ${cid}. O cliente precisava de [necessidade], e a solução foi [o que foi feito].` },
      { t: "Semana 4, bastidor", texto: `Conheça [pessoa da equipe], que cuida de [função] na ${nome} há [tempo]. Quando vier, pode procurar por [ele ou ela].` }],
    fotos: [{ t: "Pedido de fotos ao cliente", texto: `Oi! Para o perfil da ${nome} no Google, preciso destas fotos, na horizontal e com luz do dia:\n1. Fachada, de frente\n2. Entrada\n3. Ambiente por dentro\n4. Equipe\n5. Três trabalhos ou produtos\nPode ser do celular mesmo.` }],
    horario: [{ t: "Pergunta ao cliente", texto: `Oi! Me confirma o horário da ${nome} de segunda a sexta, sábado e domingo? Fecha para o almoço?` }],
    feriados: [{ t: "Pergunta ao cliente", texto: `Oi! Vou atualizar o horário dos feriados da ${nome} no Google. Vocês abrem em [feriado]? Se sim, em que horário?` }],
    dono: [{ t: "Explicação para o dono", texto: `O perfil da ${nome} no Google ainda aparece sem um dono confirmado. Isso quer dizer que ninguém da empresa está cuidando das informações. Dá para assumir de graça, e eu posso acompanhar você nesse passo.` }],
    titulo: [{ t: "Título da página", texto: `${cat} em ${cid} | ${nome}` }],
    "descricao-site": [{ t: "Descrição para a busca", texto: `${cat} em ${cid}. [Serviço 1], [serviço 2] e [serviço 3] com [diferencial]. Chame a ${nome} no WhatsApp e tire suas dúvidas.` }],
    h1: [{ t: "Frase principal", texto: `${cat} em ${cid} para [resultado que o cliente procura]` }],
    contato: [{ t: "Link do WhatsApp com mensagem", texto: `${wa}?text=${encodeURIComponent(`Olá! Vim pelo site da ${nome} e quero saber mais.`)}` }],
    robos: [{ t: "Trecho do robots.txt", texto: "User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /" }],
    perguntas: [{ t: "Perguntas para adaptar", texto: `Quanto custa [serviço] em ${cid}?\nComo funciona o atendimento da ${nome}?\nPrecisa marcar horário?\nQuais formas de pagamento aceita?\nQuais bairros e cidades atende?\nQuanto tempo leva?` }],
    schema: [{ t: "Ficha da empresa para o código", texto: `<script type="application/ld+json">\n${JSON.stringify({ "@context": "https://schema.org", "@type": "LocalBusiness", name: nome, url: e.site ?? "[site]", telephone: e.tel || "[telefone]", address: e.endereco || "[endereço completo]", areaServed: cid, sameAs: ["[link do Instagram]"] }, null, 2).replace(/</g, "\\u003c")}\n</script>` }],
  };
  return M[id] ?? [];
}
