# Análise Braza

Analisa o perfil no Google, o site e a leitura por IA de uma empresa. Gera o plano de trabalho e o relatório do cliente (PDF ou link).

## Rodar
    npm install
    cp .env.example .env.local   # GOOGLE_PLACES_API_KEY
    npm run dev
Sem a chave, roda em demonstração com uma empresa fictícia. Testes: npm test

## Onde mexer
- lib/analise.ts → regras do perfil e pesos
- lib/site.ts → leitura do site e regras de site e IA
- lib/textos.ts → textos do cliente, sugestões e prazos
- lib/lugar.ts → dados da empresa e concorrentes no Google
- lib/link.ts → link do cliente (os dados vão no próprio link, nada fica guardado)

- lib/passos.ts → passo a passo dos cartões do quadro
- lib/grade.ts → posição em 25 pontos da cidade e resumo por região. Sai sozinha ao abrir a empresa com a extensão; no celular, só no botão Ver posições (até 75 consultas do Serper); a mesma medição vale por 7 dias no aparelho
- lib/termos.ts → da categoria do Google para o que o cliente digita (busca usada no mapa). doRamo() tira das listas quem é de outro ramo; se faltar um ramo, acrescente em DIGITA
- lib/quadro.ts e app/quadro → quadro privado; a primeira análise guardada vira o "antes"

- lib/leads.ts e app/captacao → funil de captação (privado, no mesmo arquivo do quadro)
- lib/serper.ts, app/celular e app/api/conexao → fonte de dados sem extensão (celular). A chave do Serper é colada pelo dono e fica no Blob privado; só o dono gasta consultas
- lib/prospectar.ts e app/api/prospectar → busca por cidade e nicho em dois modos (sem site próprio, Google Meu Negócio fraco); pesos em fraquezas(). Usa a chave do Google, só com a senha: de 1 a 7 chamadas Text Search Enterprise por busca, 1.000 grátis por mês
- componentes/empresas.tsx e app/api/site → lista da Análise com a situação do Google e do site de cada empresa. A leitura do site é feita pelo servidor e não gasta consulta do Google nem do Serper; o resumo sai de resumir() em lib/site.ts. "Buscar mais" repete a busca num bairro
- lib/previa.ts, componentes/previa-site.tsx, componentes/movimento.ts, componentes/previa.css e app/previa → prévia de site da empresa, aberta pelo botão Prévia do site. São seis layouts (moldura, noturno, impacto, galeria, mosaico e atelie). Além deles há o site montado (estilo livre, em previa-livre.tsx e previa-livre.css): tema, abertura, serviços, sobre, avaliações e contato são escolhidos em separado em PECAS, conforme os dados da empresa (sortearPecas). Quatro em cada cinco empresas recebem um site montado, e o botão Outro layout monta mais um. Para criar uma parte nova, acrescente em PECAS, em previa-livre.tsx e no CSS, usando só as variáveis do tema. O ramo (RAMOS, pelo nome, depois pela categoria e pelo nicho) define os serviços de exemplo, as fotos, os temas e os layouts que combinam com ele; o nome da empresa escolhe o layout, a cor, o título e a foto de abertura, sempre os mesmos para a mesma empresa. movimento.ts liga as animações por atributos data- e respeita quem pede menos movimento. Tudo viaja no link: não gasta consulta nem gravação, e links antigos continuam abrindo. ?ajustar mostra a barra do Ricardo; o link do cliente vai sem ela. Fotos em public/previa (lista em ALBUM), do banco da Magnific
- lib/modelos.ts → textos prontos dos cartões
- lib/precos.ts → sugestão de preço por porte e cidade; lib/proposta.ts e app/proposta → proposta (o documento abre em /proposta/ver)
- lib/demanda.ts e app/demanda → buscas do nicho, com o arquivo do Planejador de palavras-chave
- lib/cliques.ts, app/w/[cod] e app/resultados → links de WhatsApp que contam cliques
- extensao/ → extensão do Chrome (v2). fundo.js abre as páginas do Google em segundo plano, leitor.js lê os dados que a página entrega, ponte.js liga ao sistema (lib/ponte.ts). lib/externo.ts confere os dados e monta os itens. Nada é marcado à mão. Depois de mexer: aumente a versão no manifest e rode sh extensao/empacotar.sh. Se o Google mudar a página, ajuste os índices em leitor.js.

As abas Meu quadro e Captação são privadas: senha criada em /criar-senha com link de uso único (lib/dono.ts; antes disso vale a APP_SENHA do Vercel), pedida uma vez por aparelho. Os dados ficam no Blob privado analise-braza-quadro. Fora do Vercel, a senha é "teste" e o quadro fica num arquivo temporário.
A análise é pública, sem senha (decisão do Ricardo). lib/limite.ts segura abuso simples; o teto real é a cota da Places API no Google Cloud.
A Places API não entrega descrição, serviços, postagens, respostas e outros itens: são marcados à mão e ficam fora da nota até lá.

## Produção
https://radar-gmn.vercel.app (variável GOOGLE_PLACES_API_KEY no Vercel)

Limite do Blob no plano grátis: 2.000 gravações por mês, e passar disso trava o espaço por 30 dias. Por isso os cliques param em 600 por mês (TETO) e o quadro espera 2,5 s antes de salvar.
