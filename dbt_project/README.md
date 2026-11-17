# Projeto dbt — Bazari E-Commerce Analytics

Este diretório contém o projeto **dbt (data build tool)** para transformação dos dados brutos do e-commerce Bazari (armazenados no dataset `raw` do BigQuery) nas camadas de **Staging**, **Intermediate** e **Marts**.

---

## 🏗️ Estrutura de Pastas e Materializações

| Camada | Diretório | Descrição | Materialização Padrão (`dbt_project.yml`) |
|---|---|---|---|
| **Staging** | `models/staging/bazari/` | Limpeza, renomeação de colunas e cast de tipos dos dados brutos (`_stg_bazari__sources.yml`). | `view` |
| **Intermediate** | `models/intermediate/` | Regras de negócio intermediárias, junções complexas e agegações reusáveis. | `view` |
| **Marts** | `models/marts/` | Tabelas fato e dimensão finais preparadas para Dashboards e consumo analítico. | `table` |

---

## 📏 Convenção de Nomes e Regras do Squad

Para manter a consistência em todo o projeto, todos os membros do squad devem seguir estritamente as regras de nomenclatura abaixo:

### 1. Nomes de Arquivos e Modelos
- **Staging**: Prefixados com `stg_bazari__` seguido pelo nome do recurso em inglês (ex: `stg_bazari__orders.sql`, `stg_bazari__customers.sql`).
- **Intermediate**: Prefixados com `int_` seguido pelo domínio e propósito (ex: `int_orders_aggregated.sql`).
- **Marts**: Prefixados por tipo de modelo dimensional em português/inglês:
  - Fatos: `fct_` (ex: `fct_vendas.sql`, `fct_pedidos.sql`).
  - Dimensões: `dim_` (ex: `dim_clientes.sql`, `dim_produtos.sql`).

### 2. Nomes de colunas e sufixos
Todas as colunas renomeadas devem utilizar **snake_case** e seguir os sufixos padronizados, exceto em caso de flag em que o padrão é prefixo:

| Sufixo/Prefixo | Tipo / Significado | Exemplo |
|---|---|---|
| `_id` | Chave primária ou chave estrangeira | `pedido_id`, `cliente_id`, `produto_id` |
| `_dt` | Data, horário ou timestamp | `compra_dt`, `entrega_estimada_dt` |
| `_vl` | Valor monetário ou numérico decimal | `preco_vl`, `frete_vl`, `total_vl` |
| `_qt` | Quantidade inteira ou contagem | `itens_qt`, `fotos_qt` |
| `_ds` | Descrição, nome ou texto livre | `categoria_ds`, `cidade_ds` |
| `_st` | Status ou flag categórica | `pedido_st`, `pagamento_st` |
| `is_` / `has_` | Booleano (1/0 ou true/false) | `is_entregue`, `has_avaliacao` |

---

## ⚙️ Como Configurar a Conexão com o BigQuery

1. Copie o arquivo de exemplo `profiles.yml.example` para o seu diretório home do dbt (`~/.dbt/profiles.yml`):
   ```bash
   cp profiles.yml.example ~/.dbt/profiles.yml
   ```
2. Faça login no Google Cloud (uma vez só; não há arquivo de chave, porque a organização bloqueia chaves de service account):
   ```bash
   gcloud auth application-default login
   ```
3. Defina as variáveis de ambiente necessárias ou preencha diretamente no `~/.dbt/profiles.yml`:
   ```bash
   export GCP_PROJECT_ID="seu-projeto-gcp"
   export GCP_LOCATION="US"
   ```
4. Teste a conexão com o BigQuery executando:
   ```bash
   dbt debug
   ```

### ⚠️ Regras do BigQuery Sandbox (plano gratuito)
- Tabelas e views são apagadas automaticamente após **60 dias**. Rode a carga do raw (`Ingestion/bigquery_load/`) e depois `dbt build` manualmente todo mês para recriá-las.
- O armazenamento tem cota **vitalícia** de 10 GiB (apagar dados não devolve a cota). Por isso a carga é mensal e staging/intermediate ficam como `view`.
- O Sandbox não aceita DML (`INSERT`/`UPDATE`/`MERGE`): não use materialização `incremental` nem `snapshot`.
- O SQL é GoogleSQL: use `float64` (e não `double`), `date_diff`/`timestamp_diff` (e não `datediff`/`unix_timestamp`) e `date(x)` (e não `to_date`).

---

## 📝 Como Criar um Novo Modelo de Staging

1. Consulte o arquivo `models/staging/bazari/_stg_bazari__sources.yml` para verificar se a tabela bruta está declarada.
2. Copie o modelo de modelo a partir do arquivo template:
   `models/staging/bazari/_template_stg_model.sql`
3. Crie o novo arquivo `models/staging/bazari/stg_bazari__<nome_da_tabela>.sql`.
4. Estruture o modelo com 2 CTEs principais (`source` e `renamed`):
   ```sql
   with source as (
       select * from {{ source('bazari_raw', 'orders') }}
   ),
   renamed as (
       select
           cast(order_id as string) as id_pedido,
           cast(customer_id as string) as id_cliente,
           cast(order_status as string) as st_pedido,
           cast(order_purchase_timestamp as timestamp) as dt_compra
       from source
   )
   select * from renamed
   ```
5. Execute os comandos de compilação e teste do dbt:
   ```bash
   dbt run --select stg_bazari__orders
   dbt test --select stg_bazari__orders
   ```
