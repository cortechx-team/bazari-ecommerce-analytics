with source as(
    select * from {{source('bazari_raw', 'order_payments')}}
),

renamed as (

    select 
        lower(trim(cast(order_id as string))) as id_pedido,
        cast(payment_sequential as int) as qt_sequencial_pagamento,
        lower(trim(cast(payment_type as string))) as ds_tipo_pagamento,
        cast(payment_installments as int) as qt_contagem,
        cast(payment_value as decimal(10,2)) as vl_pagamento
    from source
)

select * from  renamed