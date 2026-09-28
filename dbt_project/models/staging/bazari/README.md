# Documentação de Staging — Produtos (`stg_bazari__products`)

## 📌 Visão Geral

Este documento descreve as transformações, padronizações e decisões de negócio aplicadas no modelo de staging `stg_bazari__products.sql` (localizado em `dbt_project/models/staging/bazari/`).

O modelo atua como a camada de limpeza inicial da tabela bruta de produtos do e-commerce Bazari (`cortechx_dw.raw.products`), preparando os dados para consumo das camadas *Intermediate* e *Marts*.

---

## 🏗️ Origem e Destino

| Atributo | Valor |
|---|---|
| **Fonte Raw** | `{{ source('bazari_raw', 'products') }}` (`cortechx_dw.raw.products`) |
| **Modelo dbt** | `stg_bazari__products` |
| **Materialização** | `view` |
| **Diretório** | `dbt_project/models/staging/bazari/` |

---

## 🛠️ Transformações e Padronizações Aplicadas

1. **Estrutura em 2 CTEs:** Segue estritamente o padrão em 2 CTEs (`source` e `renamed`) sem realizar `JOIN`s, `GROUP BY`s ou alterações na contagem de linhas.
2. **Nomenclatura Padrão:** Colunas renomeadas para **inglês** e padronizadas em **`snake_case`**.
3. **Correção de Erros de Ortografia (*Typos* do Banco Bruto):**
   - `product_name_lenght` ➔ **`product_name_length`**
   - `product_description_lenght` ➔ **`product_description_length`**
4. **Casting Explicito de Tipos:**
   - Chave Primária (`product_id`) explicitada como `STRING`.
   - Colunas numéricas e de dimensão convertidas de `BIGINT` para `INTEGER`.
5. **Limpeza de Texto:** Aplicação de `TRIM()` na coluna `product_category_name` para eliminar espaços em branco nas pontas.

---

## ⚖️ Decisões de Negócio & Tratamento de Nulos (`NULL`)

Durante a análise exploratória da base bruta, foi identificada a existência de **610 produtos** com valores ausentes (`NULL`) nas colunas de categoria, descrição e dimensões. 

A estratégia de tratamento de nulos seguiu as seguintes diretrizes de negócio:

### 1. Quantidade de Fotos (`product_photos_qty`) ➔ **Tratado com `COALESCE(..., 0)`**
- **Decisão:** Todo valor `NULL` foi convertido para `0`.
- **Racional de Negócio:** A ausência de registro na quantidade de fotos indica que o anúncio foi cadastrado sem nenhuma foto publicada. Portanto, quantitativamente o produto possui **0 fotos**.

### 2. Dimensões, Peso e Atributos Físicos ➔ **Mantidos como `NULL`**
- **Decisão:** As colunas `product_weight_g`, `product_length_cm`, `product_height_cm`, `product_width_cm`, `product_name_length` e `product_description_length` **mantêm os valores `NULL` originais** para os 610 produtos não preenchidos.
- **Racional de Negócio:** Um produto real não possui peso ou dimensão igual a zero. Converter nulos para `0` distorceria análises logísticas (como médias de peso e cubagem de frete). Preservar o `NULL` mantém a integridade analítica do dado.

---

## 📊 Mapeamento de Colunas (De ➔ Para)

| Coluna Origem (Raw) | Coluna Destino (Staging) | Tipo Origem | Tipo Destino | Regra / Transformação |
|---|---|---|---|---|
| `product_id` | `product_id` | `string` | `string` | PK no topo |
| `product_category_name` | `product_category_name` | `string` | `string` | `trim(cast(... as string))` |
| `product_name_lenght` | `product_name_length` | `bigint` | `integer` | Corrigido *typo* + `cast` |
| `product_description_lenght` | `product_description_length` | `bigint` | `integer` | Corrigido *typo* + `cast` |
| `product_photos_qty` | `product_photos_qty` | `bigint` | `integer` | **`coalesce(..., 0)`** |
| `product_weight_g` | `product_weight_g` | `bigint` | `integer` | `cast` (preserva `NULL`) |
| `product_length_cm` | `product_length_cm` | `bigint` | `integer` | `cast` (preserva `NULL`) |
| `product_height_cm` | `product_height_cm` | `bigint` | `integer` | `cast` (preserva `NULL`) |
| `product_width_cm` | `product_width_cm` | `bigint` | `integer` | `cast` (preserva `NULL`) |

---

## 🚀 Como Executar e Testar

```bash
# Na pasta dbt_project
cd dbt_project

# Compilar e criar a view no Databricks
dbt build --select stg_bazari__products
```
