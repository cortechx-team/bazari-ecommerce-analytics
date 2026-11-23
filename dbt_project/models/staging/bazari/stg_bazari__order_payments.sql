-- CTE (Common Table Expression) para isolar a origem dos dados.
-- Boa prática no dbt para mapear dependências e facilitar a manutenção futura.
with source as (

    -- Seleciona os dados da tabela bruta
    select * from {{ source('bazari_raw', 'order_payments') }}

),
-- CTE de transformação dos dados, padronização para lingua inglesa e renomeação dos campos
renamed as (

    select
-- lower -> letras_minusculas, trim -> reduzir espaços entre palavras, cast -> converte um dado de um tipo para outro
        lower(trim(cast(order_id as string))) as order_id,
        cast(payment_sequential as bigint) as payment_sequential_number,
        lower(trim(cast(payment_type as string))) as payment_type,
        cast(payment_installments as bigint) as payment_installments_qty,
        -- O BigQuery não aceita numeric(12,2) dentro de cast: arredonda para 2 casas
        round(cast(payment_value as numeric), 2) as payment_value
    from source

)

-- Consulta final com dados padronizados
select * from renamed