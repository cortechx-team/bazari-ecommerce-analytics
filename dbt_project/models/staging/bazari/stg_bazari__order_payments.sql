with source as (

    select * from {{ source('bazari_raw', 'order_payments') }}

),

renamed as (

    select
        lower(trim(cast(order_id as string))) as order_id,
        cast(payment_sequential as bigint) as payment_sequential_number,
        lower(trim(cast(payment_type as string))) as payment_type,
        cast(payment_installments as bigint) as payment_installments_qty,
        -- O BigQuery não aceita numeric(12,2) dentro de cast: arredonda para 2 casas
        round(cast(payment_value as numeric), 2) as payment_value
    from source

)

select * from renamed