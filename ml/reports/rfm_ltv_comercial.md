# Reporte técnico: Modelo de valor de cliente (RFM + LTV)

**Squad:** Comercial · **Issue:** #69 · **Responsáveis:** João Rafael e Filipe · **Apoio:** Pedro
**Notebook:** [`ml/notebooks/commercial/rfm_ltv_comercial.ipynb`](../notebooks/commercial/rfm_ltv_comercial.ipynb)
**Métricas:** [`ml/metrics/rfm_ltv_comercial_metrics.json`](../metrics/rfm_ltv_comercial_metrics.json)
**Fonte:** marts do dbt no BigQuery (projeto `bazari-analytics`).
**Execução de referência:** 17/11/2026.

## 1. Objetivo
Segmentar os clientes por recência, frequência e valor (RFM), estimar o valor futuro (LTV) de cada
segmento e traduzir isso em ações e impacto em R$ para o Diretor Comercial.

## 2. Dados
- **`marts.fct_bazari__customer_value`** (grão: `customer_unique_id`): scores RFM e segmento.
- **`marts.fct_bazari__orders`** (grão: item de pedido): é agregada a pedido para recalcular o RFM em
  datas passadas.
- **`marts.dim_bazari__customers`**: só a chave, para conferir a cobertura da mart.
- **Pedidos válidos:** status diferente de `canceled` e `unavailable`.
- **Data de referência da recência:** última compra do dataset (17/10/2018), e não a data de hoje.

**Validação da base:**
- 94.983 clientes, um por linha, sem nulos;
- clientes e receita (R$ 15,74 milhões) batem com a fato de pedidos válidos;
- dos 96.096 clientes da dimensão, 1.113 (1,2%) ficam fora da mart por só terem pedidos inválidos, e
  todo cliente da mart existe na dimensão;
- recompra de 3,0%;
- recência e monetário com 20% dos clientes por quintil; frequência com 97% no score 1.

O notebook recalcula o RFM em pandas e **reproduz 100% dos scores e segmentos da mart**.

## 3. Segmentação
**Scores:**
- **R e M:** quintis (`ntile(5)`).
- **F:** faixas fixas (1, 2, 3+ pedidos), porque com recompra de 3% os quintis seriam quase todos iguais.

| Ordem | Segmento | Regra | Clientes | % base | % receita | Gasto mediano |
|---|---|---|---:|---:|---:|---:|
| 1 | campeões | F ≥ 2 e R ≥ 4 | 1.235 | 1,3% | 2,5% | R$ 236 |
| 2 | fiéis | F ≥ 2 | 1.652 | 1,7% | 3,1% | R$ 217 |
| 3 | novos de alto valor | R ≥ 4 e M ≥ 4 | 14.640 | 15,4% | 28,2% | R$ 205 |
| 4 | novos | R ≥ 4 | 22.117 | 23,3% | 10,3% | R$ 70 |
| 5 | em risco | R ≤ 2 e M ≥ 4 | 14.001 | 14,7% | 27,5% | R$ 212 |
| 6 | hibernando | R ≤ 2 | 22.964 | 24,2% | 10,6% | R$ 70 |
| 7 | precisam de atenção | demais (F = 1 e R = 3) | 18.374 | 19,3% | 17,8% | R$ 105 |

**Decisão:** os 7 segmentos da mart ficam como estão.
- Nenhum segmento está vazio.
- Os segmentos separam valor (gasto mediano de R$ 70 a R$ 236) e recência.
- Novos de alto valor + em risco concentram 56% da receita.

Dividir "precisam de atenção" por valor fica como melhoria futura.

## 4. Método de LTV
**LTV de 6 meses do segmento = pedidos esperados por cliente × ticket dos pedidos futuros**, os
dois medidos no histórico:
1. tira-se uma "foto" do RFM numa data de corte, usando só as compras anteriores a ela;
2. mede-se quanto cada segmento comprou nos 6 meses seguintes.

Se o segmento teve menos de 30 pedidos futuros, usa-se o ticket geral. O horizonte é fixo em
6 meses porque prever "a vida toda" não é verificável.

**Em linguagem de negócio:** "um cliente deste segmento, no histórico recente, gerou em média R$ X
nos 6 meses seguintes".

## 5. Avaliação (divisão por data, não aleatória)
| Janela | Foto do RFM | Compras observadas até |
|---|---|---|
| Calibração (estima parâmetros) | 01/09/2017 | 01/03/2018 |
| Teste (mede o erro) | 01/03/2018 | 01/09/2018 |

| Métrica | Valor |
|---|---:|
| WAPE da receita por segmento (modelo segmentado) | **31,8%** |
| WAPE do baseline (mesmo LTV para todos) | 48,5% |
| Erro do total previsto (previsto ÷ real − 1) | +30,8% |
| Maior variação na participação de um segmento entre janelas | 0,76 p.p. |
| Correlação de Spearman do ranking de LTV entre janelas | 0,89 |
| % de clientes no mesmo segmento após 6 meses | 39,7% |

**Leitura:**
- Segmentar reduz o erro em cerca de um terço frente ao baseline.
- O erro é pequeno nos segmentos de maior valor (novos de alto valor −2%, em risco +4%).
- O total é superestimado. A hipótese é a sazonalidade (a calibração tem Black Friday e Natal e o teste
  não), mas ela não foi comprovada.
- Os segmentos são estáveis em tamanho e em ranking de valor. O Spearman usa só 7 pontos (os
  segmentos): é um indício de estabilidade, não um teste estatístico.
- Os clientes migram muito entre segmentos: 96% dos novos de alto valor viram "em risco" em 6 meses
  sem nova compra.

## 6. Resultado e tradução para o negócio
A base atual deve gerar **≈ R$ 180 mil nos próximos 6 meses** sem nenhuma ação, pouco mais de 1% da
receita histórica. A receita depende de aquisição, e a recompra é a alavanca a desenvolver.
Como os parâmetros (mar–set/2018) não têm Black Friday nem Natal e os próximos 6 meses têm, o número
pode estar subestimado; o sentido do viés é incerto, então vale como ordem de grandeza.

**Como o impacto foi estimado:**
> impacto = clientes × taxa de retorno observada × uplift da ação (premissa) × ticket futuro

O ticket futuro é o valor médio do pedido de quem voltou na janela mais recente, o mesmo do LTV. Não se
usa o ticket da primeira compra, porque quem volta não gasta o mesmo (em "novos": R$ 70 na primeira
compra e cerca de R$ 137 na volta).

| Segmento | O que significa para as vendas | Ação sugerida | Impacto em 6 meses |
|---|---|---|---:|
| novos de alto valor | Primeira compra grande e recente (mediana de R$ 205), somando 28% da receita. Sem nova compra, 96% viram "em risco" em 6 meses. | Pós-venda caprichado e cupom de 2ª compra (60 dias) | R$ 31,9 mil |
| em risco | Gastaram muito numa única compra há mais de um ano; são 28% da receita histórica, mas só ~1% volta sozinho. | Reativação com oferta forte, priorizando quem gastou mais | R$ 27,2 mil |
| novos | Compra recente e pequena (mediana de R$ 70): muita gente, pouco valor individual. | Régua automática de boas-vindas (e-mail, push) | R$ 18,7 mil |
| precisam de atenção | Uma compra há 7 a 10 meses; sem estímulo, 62% hibernam e 36% entram em risco. | Lembrete com recomendação baseada na 1ª compra | R$ 12,6 mil |
| hibernando | Compra antiga e de baixo valor; dificilmente voltam. | Só comunicação de custo zero (newsletter) | R$ 6,5 mil |
| campeões | Os que mais voltam (6% em 6 meses), mas são só 1,3% da base. | Programa de fidelidade e benefício na próxima compra | R$ 6,0 mil |
| fiéis | Já compraram mais de uma vez, mas há quase um ano; voltam mais que a média. | Lembrete de recompra + frete grátis por tempo limitado | R$ 5,8 mil |
| **Total** | | | **≈ R$ 108,8 mil** |

**Recomendação:** concentrar verba em **novos de alto valor** e **em risco**, que somam 54% do impacto
estimado. Os novos de alto valor vêm primeiro: agir logo após a primeira compra é mais barato que
reativar depois. "Novos" é o 3º maior impacto (17%) e tem ação barata e automática.

## 7. Entrega para o dashboard
- **Segmento por cliente:** já está na mart (`rfm_segment`).
- **LTV por segmento:** o notebook grava `ml.ltv_bazari__segments` no BigQuery, uma tabela de 7 linhas com
  LTV, frase, ação e impacto, ligada à mart por `rfm_segment` (formato na seção 6 do notebook).
- O dashboard da Bazari (HTML, publicado na Vercel, público e sem login) lê um cubo agregado gerado a partir
  do BigQuery. Só agregados são publicados.
- No Sandbox, a tabela expira em 60 dias; para recriá-la, basta rodar o notebook de novo.

## 8. Limitações
- **Recompra baixa (3%):** o LTV individual fica entre R$ 1 e R$ 12 em 6 meses. O resultado vale só
  por segmento; **não prometemos previsão individual**.
- **Sazonalidade:** a avaliação superestimou o total em 31% (hipótese: sazonalidade, não comprovada). Na
  projeção atual o efeito pode ser o oposto. Usar como ordem de grandeza e ranking.
- **Uma única janela de teste:** a última compra válida do dataset é de 03/09/2018, então não há como
  testar em mais janelas. A última compra com qualquer status (17/10/2018) só serve de data de
  referência da recência.
- **Recência relativa:** medida em relação à última compra do dataset, e não à data de hoje.
- **Impacto em R$:** depende de uplifts assumidos e de um ticket futuro baseado em poucos pedidos por
  segmento (cerca de 90 em "em risco"; foi R$ 152 na calibração e R$ 204 no teste). Não desconta o custo
  das ações. Validar com a squad e com teste A/B antes de virar meta.
- **Melhorias futuras:**
  - dividir "precisam de atenção" por valor;
  - comparar com BG/NBD + Gamma-Gamma;
  - fazer backtest com várias datas de corte e janelas do mesmo período do ano.
