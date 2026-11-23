# Reporte técnico: Previsão de atraso de entrega

**Squad:** Logística · **Issue:** #70 · **Responsáveis:** David, Antônio e Lara · **Apoio:** Thaís
**Notebook:** [`ml/notebooks/logistics/delivery_delay_prediction.ipynb`](../notebooks/logistics/delivery_delay_prediction.ipynb)
**Métricas:** [`ml/metrics/delivery_delay_metrics.json`](../metrics/delivery_delay_metrics.json)
**Fonte:** marts do dbt no BigQuery (projeto `bazari-analytics`).

## 1. Objetivo
Responder, no momento em que o pedido é aprovado, "este pedido vai atrasar? (sim/não)", para o Head de
Logística acompanhar antes os pedidos de maior risco e entender o que mais pesa no atraso.

## 2. Dados
- **`marts.fct_bazari__deliveries`** (grão: pedido): alvo `is_delayed`.
- **`marts.dim_bazari__sellers`**: estado do vendedor.
- **`marts.fct_bazari__orders` + `marts.dim_bazari__products`**: categoria, nº de itens, peso e dimensões.

**Base de treino:** só pedidos entregues. Dos 99.441 pedidos, 2.965 não têm data de entrega e ficam de fora;
sobram 96.476, dos quais **8,1% atrasaram** (classe minoritária). A limpeza remove outros 30 pedidos
(14 sem data de aprovação, 5 com frete extremo, 4 com prazo negativo, 7 com prazo extremo), ficando com 96.446.

## 3. Variáveis e por que não vazam
Só entra o que já se sabe quando o pedido é aprovado.

| Variável | Por que não vaza |
|---|---|
| `customer_state`, `seller_state`, `mesmo_estado` | endereço e cadastro, conhecidos na compra |
| `distance_km_amount`, `total_freight_amount`, `frete_por_km` | distância entre CEPs e frete cobrado no checkout |
| `prazo_prometido_dias` | data estimada de entrega (definida na compra) menos a data de aprovação |
| `mes_compra`, `dia_semana` | calendário da aprovação |
| `n_items`, `total_weight_g`, `total_volume_cm3`, `category_name` | conteúdo do carrinho |
| `taxa_atraso_vendedor` | usa só pedidos do vendedor **já entregues antes da aprovação** do pedido atual |

**Fora de propósito:** data real de entrega, dias de atraso, nota de avaliação e status final.

**Histórico do vendedor:** a taxa é suavizada (equivale a 50 pedidos fictícios na média da loja). Um teste no
notebook recalcula 300 pedidos "na mão" e confere que nenhum usa informação futura.

## 4. Divisão por data
Corte no tempo (nunca sorteio), pela data de aprovação. Dentro do treino, o trecho mais recente é a validação,
usada para escolher o limiar e comparar variáveis.

| Conjunto | Período | Pedidos | % que atrasa |
|---|---|---:|---:|
| Treino (ajuste) | 15/09/2016 a 20/03/2018 | 61.724 | 9,0% |
| Validação | 20/03/2018 a 26/05/2018 | 15.432 | 8,1% |
| **Teste** | 26/05/2018 a 29/08/2018 | 19.290 | **5,3%** |

## 5. Modelos
- **Base:** regressão logística.
- **Final:** LightGBM (árvores em sequência), com parâmetros buscados por validação cruzada que respeita o tempo.
- **Desbalanceamento:** pesos de classe (`class_weight='balanced'`) nos dois modelos. Preferimos pesos a
  reamostragem porque não apagam nem inventam pedidos. A saída é uma **nota de risco**, não uma probabilidade.

## 6. Métricas (classe "atrasa", mesmo conjunto de teste)
| Modelo | Limiar | Precisão | Recall | F1 | ROC-AUC | PR-AUC |
|---|---:|---:|---:|---:|---:|---:|
| Regressão logística | 0,73 | 9,3% | 24,6% | 0,135 | 0,713 | 0,108 |
| **LightGBM** | **0,61** | **13,6%** | **46,4%** | **0,210** | **0,743** | **0,121** |

Um sorteio teria precisão de 5,3%. Acurácia não é usada, porque 95% dos pedidos chegam no prazo.

**Leitura:** com o limiar escolhido, o LightGBM marca 18% dos pedidos, pega 472 dos 1.017 atrasos (46%) e 14 em
cada 100 alertas são atrasos reais (2,6 vezes um sorteio). 86% dos alertas são alarmes falsos, então o modelo
**serve para priorizar acompanhamento**, não para garantir um atraso individual.

## 7. Limiar de decisão
**Premissa (a validar com o Head de Logística):** um atraso não avisado custa 10 vezes um alerta desnecessário.
O limiar é o de menor custo total **na validação**.

| Atraso não avisado custa | Limiar | % de pedidos em alerta | Recall | Precisão |
|---|---:|---:|---:|---:|
| 5 alertas | 0,80 | 7% | 24% | 27% |
| **10 alertas** | **0,61** | 31% | 61% | 16% |
| 20 alertas | 0,49 | 53% | 79% | 12% |

*Valores da validação. No teste, em 0,61, os alertas caem para 18% dos pedidos, porque a taxa de atraso caiu.*

**Custo no teste (premissa 10 para 1):** não alertar nada = 10.170; alertar todos = 18.273; LightGBM = 8.454
(**−17%** frente a não alertar).

## 8. O que mais pesa no atraso (importância por permutação)
| Variável | Queda do ROC-AUC ao embaralhar |
|---|---:|
| `prazo_prometido_dias` | **0,312** |
| `seller_state` | 0,007 |
| `mes_compra` | 0,003 |
| `n_items` | 0,003 |
| `taxa_atraso_vendedor` | 0,001 |
| demais (frete, peso, volume, distância, estado do cliente...) | ≈ 0 ou negativa |

- **O prazo prometido domina.** 15,5% dos pedidos com prazo de até 11 dias atrasam, contra 0,7% nos de 30 dias
  ou mais. O risco é mais de **promessa apertada** do que de distância.
- **Distância pesa pouco por si só:** pedidos até 96 km atrasam 12,0%; as outras faixas, de 2,5% a 4,5%.
- **Região:** o estado do vendedor é o 2º fator. No teste, MA (13,9%) e MS (11,6%) têm mais atraso que a média
  (5,3%), mas com poucos pedidos (115 e 138).
- **Variáveis sem efeito no teste** (importância negativa) são candidatas a sair numa próxima versão.

## 9. Entrega para o dashboard
O dashboard da Bazari lê um cubo agregado gerado a partir do BigQuery. 
O notebook grava **duas tabelas agregadas** no dataset `ml` (nunca no `marts`, que é do dbt),
calculadas no conjunto de teste:
- `ml.delivery_feature_importance`: importância de cada variável;
- `ml.delivery_risk_by_region`: por estado e por categoria, com taxa real, nota média de risco, % de alertas e
  precisão dos alertas. **Volume mínimo: 100 pedidos**; abaixo disso, `volume_suficiente = False`.

A previsão pedido a pedido **não é publicada**, porque o dashboard é público. No Sandbox do BigQuery, as
tabelas expiram em 60 dias; para recriá-las, basta rodar o notebook de novo.

## 10. Limitações
- **Vendedor do primeiro item:** pedido com vários vendedores fica com o do primeiro item na mart.
- **Sem transportadora:** o vendedor é a referência para qualquer leitura de "transportadora".
- **Precisão baixa:** 86% dos alertas são alarmes falsos.
- **Mudança de período:** a taxa de atraso foi de 9,0% para 8,1% e para 5,3%. Há uma única janela de teste de
  cerca de 3 meses; reavaliar modelo e limiar com frequência.
- **Pedidos não entregues ficam de fora:** os muito atrasados no fim do período podem estar entre eles, então a
  taxa recente pode estar subestimada.
- **Histórico do vendedor instável:** ajuda na validação (+0,030 de ROC-AUC) e atrapalha no teste (sem ele, 0,774
  contra 0,743). Reavaliar com mais dados.
- **Premissa de custo (10 para 1)** é uma estimativa, não custo real em R$.
- **Distância ausente em 14% dos pedidos:** preenchida com a mediana do estado do cliente (calculada no treino).
- **Melhorias futuras:** retirar variáveis sem efeito, backtest com várias janelas, calibrar as notas e incluir a
  transportadora quando existir.
