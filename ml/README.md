# Machine Learning & Analytics

Módulos de Machine Learning para atender as dores das personas do projeto:

- `notebooks/`: análises exploratórias preliminares e prototipagem de modelos, organizadas por squad (ex.: `notebooks/commercial/`).
- `metrics/`: métricas de avaliação geradas pelos notebooks (só agregados, nunca linhas de cliente).
- `reports/`: seções do reporte técnico de cada modelo (método, métricas, limitações).
- `src/`: scripts Python de pré-processamento, engenharia de recursos, treinamento e avaliação de modelos.

## Modelos

| Modelo | Squad | Notebook | Métricas | Reporte |
|---|---|---|---|---|
| Valor de cliente (RFM + LTV), issue #69 | Comercial | [`rfm_ltv_comercial.ipynb`](notebooks/commercial/rfm_ltv_comercial.ipynb) | [`rfm_ltv_comercial_metrics.json`](metrics/rfm_ltv_comercial_metrics.json) | [`rfm_ltv_comercial.md`](reports/rfm_ltv_comercial.md) |
| Previsão de atraso de entrega, issue #70 | Logística | [`delivery_delay_prediction.ipynb`](notebooks/logistics/delivery_delay_prediction.ipynb) | [`delivery_delay_metrics.json`](metrics/delivery_delay_metrics.json) | [`delivery_delay.md`](reports/delivery_delay.md) |

## Como rodar os notebooks

1. Instalar as dependências do `requirements.txt` da raiz.
2. Copiar o `.env.example` para `.env` e preencher `GCP_PROJECT_ID` e `GCP_LOCATION`.
3. Fazer login no Google Cloud uma vez: `gcloud auth application-default login`.

## Boas práticas
- Não commitar credenciais: o `.env` fica fora do git e a autenticação usa o `gcloud`.
- Não commitar dados exportados nem saídas com linhas de clientes. Só agregados.
- Notebooks leem as marts e gravam só tabelas **agregadas** no dataset `ml` do BigQuery, que alimenta o dashboard. Nunca gravar no `marts` (do dbt) nem publicar linhas de clientes ou pedidos.
- No Sandbox do BigQuery, as tabelas do `ml` expiram em 60 dias. Para recriá-las, rodar o notebook de novo.
