with source as (

    select * from {{ source('bazari_raw', 'orders') }}

),

renamed as (

    select
        -- Chaves (PK e FK)
        cast(order_id as string) as order_id,
        cast(customer_id as string) as customer_id,

        -- Atributos e Status
        lower(trim(cast(order_status as string))) as order_status,

        -- Timestamps e Datas
        cast(order_purchase_timestamp as timestamp) as purchased_at,
        cast(order_approved_at as timestamp) as approved_at,
        cast(order_delivered_carrier_date as timestamp) as delivered_carrier_at,
        cast(order_delivered_customer_date as timestamp) as delivered_at,
        cast(order_estimated_delivery_date as date) as estimated_delivery_date

    from source

)

select * from renamed
