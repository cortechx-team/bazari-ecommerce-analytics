# Product

## Platform

web

## Users

Times de comercial e logística da Bazari (e-commerce). Usam o dashboard para investigar:
filtram período, estado e categoria para achar onde a receita, o frete ou o atraso
mudaram e por quê. O mesmo painel é projetado em reuniões de acompanhamento e lido no
notebook ou monitor no dia a dia. Uso em celular não é prioridade.

## Product Purpose

Dashboard central da Bazari com três páginas (Visão geral, Comercial e Logística) sobre os
marts do dbt (dataset `marts` no BigQuery). Substitui o relatório do Looker Studio "Visão
Geral-Logística-Comercial_Bazari" (páginas Logística 1–3 e Comercial 1–3), que hoje tem
gráficos quebrados após a migração para o BigQuery. Sucesso: cada pergunta de negócio do
Looker é respondida numa tela, legível a distância, e os filtros levam da visão ao recorte
sem trocar de ferramenta.

## Positioning

Cada gráfico é uma pergunta de negócio com a resposta destacada (padrão herdado do Looker
e exigido pelo guia de identidade). O painel não consulta o BigQuery diretamente: lê um
cubo agregado estático gerado pelo workflow diário.

## Operating Context

- Dados: marts `fct_bazari__orders`, `fct_bazari__deliveries`, `fct_bazari__customer_value`,
  `agg_bazari__customer_product_repurchase`, `dim_bazari__products/sellers/customers`.
- O dataset (Olist) vai de out/2016 a ago/2018; a "data atual" das métricas de recência é a
  última compra do dataset.
- O dataset não tem transportadora; o vendedor é usado como referência logística.

## Capabilities and Constraints

- Frontend em `frontend/` (Vite + React + TypeScript), servindo o JSON estático em
  `frontend/public/data/dashboard.json`.
- Contratos internos de visualização em `frontend/src/api/types.ts`; filtros e métricas são
  calculados no navegador a partir do cubo agregado.
- Filtros globais: período, estado e categoria, válidos nas três páginas.
- Só tema claro (decisão do usuário; o guia não define tema escuro).

## Brand Commitments

- Guia "Identidade visual do dashboard Bazari" é vinculante: cores da marca (verde-petróleo
  #204D52, coral #E9734F, quase preto #1E1D1B, off-white #F4F3EF), apoio, cores com
  significado fixo, paleta categórica e escalas; fonte única Montserrat com a tabela de
  tamanhos; títulos de gráfico como pergunta de negócio em caixa de frase; formatos pt-BR;
  rodapé com fonte e data. Não criar cores ou fontes novas sem alinhar com a liderança.
- Coral significa sempre atraso ou atenção, nunca receita.
- Logotipo: o mesmo do Looker (`frontend/public/bazari-logo.png`, extraído do relatório).
  O hexágono do logo pode ser usado como marcador, sem exagero.
- Navegação em barra lateral com Visão geral, Comercial e Logística (pedido do usuário).

## Evidence on Hand

- Looker atual (valores de referência): taxa de atraso 7,87%, média de atraso 9,55 dias,
  44,98% dos vendedores com atraso, 2.965 pedidos não entregues, distância média 576,27 km,
  frete médio R$ 22,82, receita ~R$ 12,7 mi, ~98,7 mil pedidos, ticket médio ~R$ 129,
  ~95,4 mil clientes, ~3,1 mil vendedores, 3,3 parcelas, taxa de recompra 3,00%.
- O cubo público não contém identificadores de clientes nem coordenadas. O ID de vendedor
  é mantido somente para o ranking logístico agregado.

## Product Principles

1. Pergunta e resposta: todo gráfico responde uma pergunta e mostra a resposta.
2. Legível a distância: números e títulos funcionam projetados numa sala.
3. Do panorama ao recorte: filtros e ordem das seções levam do resumo ao detalhe.
4. Mesma coisa, mesma cor, em todas as páginas.

## Accessibility & Inclusion

Não usar vermelho e verde juntos (daltonismo); identidade nunca só por cor (rótulos e
legendas). Contraste AA para texto.
