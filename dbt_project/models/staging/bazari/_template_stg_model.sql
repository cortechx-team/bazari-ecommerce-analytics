{{ config(enabled = false) }}

/*
  TEMPLATE MODEL STAGING - BAZARI E-COMMERCE ANALYTICS
  ----------------------------------------------------
  Instruções para o time:
  1. Todo modelo de staging DEVE seguir a estrutura em 2 CTEs: `source` e `renamed`.
  2. A CTE `source` lê os dados diretamente de `{{ source('bazari_raw', 'nome_tabela') }}`.
  3. A CTE `renamed` realiza:
     - Casts explícitos de tipo (string, timestamp, float64, integer, boolean).
     - Padronização de nomes de colunas em snake_case e nomes em português ou prefixados pelo squad.
     - Limpeza básica (ex: trim de strings).
  4. O arquivo final deve ser salvo como `stg_bazari__<nome_recurso>.sql`.
*/
with source as (

    select * from {{ source('bazari_raw', 'nome_tabela_bruta') }}

),

renamed as (

    select
        -- Chaves (PKs e FKs)
        cast(id_bruto as string) as id_recurso,
        cast(fk_bruta as string) as id_recurso_relacionado,

        -- Atributos e Categorias
        trim(cast(campo_texto as string)) as ds_descricao,
        cast(campo_status as string) as st_status,

        -- Valores e Métricas
        cast(campo_valor as float64) as vl_valor,
        cast(campo_quantidade as integer) as qt_quantidade,

        -- Datas e Horários
        cast(campo_data_criacao as timestamp) as dt_criacao

    from source

)

select * from renamed
