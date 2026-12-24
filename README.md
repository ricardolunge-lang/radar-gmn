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

O app é público, sem senha (decisão do Ricardo). lib/limite.ts segura abuso simples; o teto real é a cota da Places API no Google Cloud.
A Places API não entrega descrição, serviços, postagens, respostas e outros itens: são marcados à mão e ficam fora da nota até lá.

## Produção
https://radar-gmn.vercel.app (variável GOOGLE_PLACES_API_KEY no Vercel)
