with source as (

    select * from {{ source('bazari_raw', 'order_items') }}

),

renamed as (

    select
	-- Chave Primária Composta (Surrogate Key)
	concat(order_id, '_', order_item_id) as sk_order_item,

        -- Chaves e identificadores (regra: sufixo _id)
        cast(order_id as string) as order_id,
        cast(order_item_id as string) as order_item_id,
        cast(product_id as string) as product_id,
        cast(seller_id as string) as seller_id,

        -- Valores monetários (regra: sufixo _amount)
        cast(price as float64) as price_amount,
        cast(freight_value as float64) as freight_amount,

        -- Datas e Horários (regra: sufixo _at para timestamp)
        cast(shipping_limit_date as timestamp) as shipping_limit_at

    from source

)

select * from renamed
