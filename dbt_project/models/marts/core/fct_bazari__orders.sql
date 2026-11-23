with order_items as (
    -- Base da fato: uma linha por item de pedido (order_id + order_item_id).
    -- A staging já traz a chave surrogate sk_order_item.
    select
        sk_order_item,
        order_id,
        product_id,
        seller_id,
        price_amount,
        freight_amount
    from {{ ref('stg_bazari__order_items') }}
),

orders as (
    -- Uma linha por pedido: status, datas e forma de pagamento.
    -- payment_value não é trazido: no grão de item ele se repetiria em
    -- todos os itens do pedido e a soma contaria o pagamento várias vezes.
    select
        order_id,
        customer_id,
        order_status,
        purchased_at,
        approved_at,
        payment_type,
        payment_installments
    from {{ ref('int_bazari__orders') }}
),

reviews as (
    -- Uma linha por pedido (a review mais recente, já deduplicada no intermediate).
    select
        order_id,
        review_score
    from {{ ref('int_bazari__orders_reviews') }}
),

customers as (
    -- Uma linha por customer_id: traduz o cliente do pedido para a pessoa
    -- (customer_unique_id), que é a chave da dim_bazari__customers.
    select
        customer_id,
        customer_unique_id
    from {{ ref('stg_bazari__customers') }}
),

final as (
    -- Todos os joins são left join com tabelas de uma linha por pedido ou
    -- por cliente, então o número de linhas continua igual ao de itens.
    -- Os campos do pedido (status, datas, pagamento, review) se repetem
    -- em todos os itens do mesmo pedido.
    select
        oi.sk_order_item,
        oi.order_id,
        c.customer_unique_id,
        oi.seller_id,
        oi.product_id,
        o.order_status,
        o.purchased_at,
        o.approved_at,
        oi.price_amount   as item_price_amount,
        oi.freight_amount as freight_value_amount,
        r.review_score,
        o.payment_type,
        o.payment_installments
    from order_items as oi
    left join orders as o
        on oi.order_id = o.order_id
    left join reviews as r
        on oi.order_id = r.order_id
    left join customers as c
        on o.customer_id = c.customer_id
)

select * from final
