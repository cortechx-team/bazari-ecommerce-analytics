# Carregamento de dados brutos na camada Raw (BigQuery)

Carrega os dados do Supabase e da API bazari-server direto no dataset `raw` do BigQuery (Sandbox, plano gratuito). Substitui os notebooks de `Ingestion/databricks_load/`.

## Destino

Dataset `raw` do projeto GCP definido em `GCP_PROJECT_ID`. Cada tabela é sobrescrita a cada execução (`WRITE_TRUNCATE`) via load job, que é gratuito e permitido no Sandbox (o Sandbox não aceita `INSERT`/`UPDATE`/`MERGE`).

## Fonte dos dados

- **Supabase:** todas as tabelas listadas pela API REST, com a paginação de `db/extract/db_connection.py`.
- **API bazari-server:** `products`, `sellers` e `category_translation`, com o retry de `Ingestion/json_server_api/extract.py`. Se o Supabase tiver uma tabela com o mesmo nome, vale a versão da API.

## Validação

- **Volumetria:** o script falha se o número de linhas gravadas for diferente do extraído.
- **Unicidade e nulos nas chaves:** cobertos pelos testes do dbt na camada staging (`dbt build`).

## Como executar

Com as variáveis do `.env.example` preenchidas e o login feito (`gcloud auth application-default login`), a partir da raiz do repositório:

```bash
python -m Ingestion.bigquery_load.load_bigquery
```

Depois da carga, rode o `dbt build` (ver `dbt_project/README.md`) para recriar staging, intermediate e marts.

## ⚠️ Rodar manualmente uma vez por mês

Por enquanto a carga não é automatizada. Carga + `dbt build` precisam ser rodados à mão, de preferência todo mês:

- O Sandbox apaga tabelas e views após 60 dias: sem uma nova carga dentro desse prazo, o Looker Studio fica sem dados.
- O armazenamento tem cota vitalícia de 10 GiB e cada carga completa usa ~165 MB: rodar mais de uma vez por mês gasta cota à toa. O log mostra o tamanho de cada tabela para acompanhar o consumo.
