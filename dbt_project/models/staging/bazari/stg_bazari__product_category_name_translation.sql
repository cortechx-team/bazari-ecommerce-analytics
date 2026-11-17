-- CTE (Common Table Expression) para isolar a origem dos dados.
-- Boa prática no dbt para mapear dependências e facilitar a manutenção futura.

-- Seleciona os dados da tabela bruta
with source as(
    select * from {{source('bazari_raw', 'category_translation')}}
),

-- CTE de transformação, padronização e renomeação dos campos
renamed as (
-- lower -> letras_minusculas, trim -> reduzir espaços entre palavras, cast -> converte um dado de um tipo para outro
    select 
        lower(trim(cast(product_category_name as string))) as product_category_name,
        lower(trim(cast(product_category_name_english as string))) as product_category_name_english
    from source
)

-- Consulta final com dados padronizados
select * from  renamed