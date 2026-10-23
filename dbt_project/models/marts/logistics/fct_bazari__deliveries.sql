with orders as (
    -- Base da fato: uma linha por pedido, com datas e frete total do pedido.
    select
        order_id,
        customer_id,
        approved_at,
        cast(estimated_delivery_date as timestamp) as estimated_delivery_at,
        delivered_at as delivered_customer_at,
        freight_amount as total_freight_amount
    from {{ ref('int_bazari__orders') }}
),

sellers_distance as (
    -- Uma linha por pedido: vendedor do primeiro item do pedido (menor
    -- order_item_id) e distância em linha reta até o cliente.
    select
        order_id,
        seller_id,
        distance_km_amount
    from {{ ref('int_bazari__sellers_distance') }}
),

customers as (
    -- Uma linha por customer_id. Como o customer_id é gerado a cada pedido,
    -- o estado (state) aqui é o endereço daquele pedido, e não o endereço
    -- mais recente da pessoa (que é o que está na dim_bazari__customers).
    select
        customer_id,
        customer_unique_id,
        state as customer_state
    from {{ ref('stg_bazari__customers') }}
),

final as (
    select
        o.order_id,
        c.customer_unique_id,
        sd.seller_id,
        c.customer_state,
        sd.distance_km_amount,
        o.total_freight_amount,
        o.approved_at,
        o.estimated_delivery_at,
        o.delivered_customer_at,

        -- Diferença em dias entre a entrega real e a estimada, com fração
        -- (ex: 1.5 = um dia e meio). Positivo = atraso; negativo = adiantado.
        -- A data estimada não tem horário (vale 00:00), então uma entrega no
        -- próprio dia estimado já conta como atraso, igual ao is_delayed.
        -- Não arredondamos: uma entrega minutos após 00:00 viraria 0.00 e
        -- deixaria de bater com is_delayed = true.
        -- Fica null quando o pedido não tem data de entrega.
        (unix_timestamp(o.delivered_customer_at) - unix_timestamp(o.estimated_delivery_at)) / 86400
            as delivery_delay_days,

        -- true quando a entrega real é posterior à estimada.
        -- Pedido sem data de entrega (cancelado, em trânsito etc.) fica null,
        -- e não false: não dá para afirmar se houve atraso.
        case
            when o.delivered_customer_at is null then null
            else o.delivered_customer_at > o.estimated_delivery_at
        end as is_delayed

    from orders as o
    left join sellers_distance as sd
        on o.order_id = sd.order_id
    left join customers as c
        on o.customer_id = c.customer_id
)

select * from final
