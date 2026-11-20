# Do Looker para o dashboard

Revisão gráfico a gráfico do relatório "Visão Geral-Logística-Comercial_Bazari" (6 páginas)
contra as 3 páginas novas. No Looker, várias peças estão quebradas desde a migração para o
BigQuery ("Métrica inválida"/"Dimensão inválida"); todas foram recriadas aqui.

## Logística 1, 2 e 3 → página **Logística**

| Looker | Status no Looker | Dashboard |
|---|---|---|
| KPI Taxa de atraso | ok | KPI "Taxa de atraso" |
| KPI Média de atraso (dias) | ok | KPI "Dias de atraso" |
| KPI Percentual de vendedores com atraso | ok | KPI "Vendedores com atraso" |
| KPI Quantidade de pedidos não entregues | ok | KPI "Pedidos não entregues" |
| KPI Média do frete / Distância média (km) | ok (repetidos na Logística 2) | KPI "Frete médio", com a distância média na nota |
| Qual a taxa de atraso em cada estado? (top 10 + Outros) | ok | "Qual a taxa de atraso em cada estado?" com os 27 estados, linha da média e acima da média em coral |
| Frete médio por estado | ok (repetido nas páginas 1 e 2) | "Quanto custa o frete em cada estado?" com média entre estados |
| Quais os estados com maior tráfego… (compras × vendas) | ok | "Quais estados mais compram e mais vendem?" com "Outros" |
| Taxa de atrasos por categoria (tabela de 74 linhas) | ok | Ranking "Qual a relação da categoria com o atraso?" + tabela de detalhe ordenável |
| Volume de pedidos por categoria (treemap) | ok | Barras horizontais "Quais categorias têm mais pedidos?" (o guia prefere barras a treemap) |
| Valor médio do frete por categoria | **quebrado** | Coluna "Frete médio" na tabela de detalhe por categoria |
| Relação da categoria do produto com o atraso | **quebrado** | Ranking de atraso por categoria (mesma pergunta) |

**Novos, por análise:** atraso por mês (quando o problema aconteceu), atraso por faixa de
distância (explica parte do atraso por estado) e vendedores que mais atrasam (com a nota da
transportadora).

## Comercial 1, 2 e 3 → página **Comercial**

| Looker | Status no Looker | Dashboard |
|---|---|---|
| KPIs Receita, Pedidos, Ticket médio, Clientes | ok | KPIs com variação contra o período anterior |
| KPIs Parcelas, Vendedores, Categoria top | ok | Notas dos KPIs (parcelas e vendedores) e resposta do ranking de categorias |
| KPI Taxa de recompra | ok | KPI "Taxa de recompra" |
| Em quais meses vendemos mais? | **quebrado** | Gráfico de linha com seletor Receita |
| Em quais meses recebemos mais pedidos? | **quebrado** | Mesmo gráfico, seletor Pedidos |
| Qual o ticket médio por mês? | **quebrado** | Mesmo gráfico, seletor Ticket médio (cor do ticket médio) |
| Como os clientes pagam seus pedidos? | **quebrado** | Barras por forma de pagamento + parcelas na resposta |
| Lucro por cada categoria | **quebrado** | "Quais categorias geram mais receita?" — o dataset não tem custo, então é receita (nota no gráfico) |
| Em quais meses do ano de 2017 a categoria vende mais? | **quebrado** | Mapa de calor categoria × mês com o pico de cada categoria marcado |
| Quantos pedidos cada cliente faz? | **quebrado** | Barras por quantidade de pedidos |
| Taxa de recompra por categoria | **quebrado** | Ranking com a taxa geral como referência |

**Novo:** segmentos RFM ("Em quais grupos de clientes devemos agir?"), já calculados em
`fct_bazari__customer_value`.

## Página **Visão geral** (nova)

Resumo para abrir reuniões: os 5 KPIs principais, receita/pedidos por mês, categorias com
mais receita, estados e meses com mais atraso, e os segmentos RFM.

## Ordem das seções

Cada página vai do panorama ao detalhe: KPIs → tempo (quando) → onde (estados) → o quê
(categorias) → tabelas de detalhe no fim, como pede o guia ("análises de detalhe no fim da
página"). Todo gráfico termina numa linha de resposta marcada pelo hexágono do logotipo.

## Pendências para a API

- O mapa de calor de sazonalidade está fixo em 2017 (como no Looker). Com a API, o ano pode
  seguir o filtro de período.
- `previous` (KPIs do período anterior) e `byCategory` (tabela de detalhe da Logística) são
  campos novos do contrato em `src/api/types.ts`.
