with customers as (
    select * from {{ ref('stg_bazari__customers') }}
),

orders as (
    select * from {{ ref('stg_bazari__orders') }}
),

customer_orders as (
    select
        c.customer_unique_id,
        c.zip_code,
        c.city,
        c.state,
        o.order_id,
        o.purchased_at
    from customers as c
    left join orders as o
        on c.customer_id = o.customer_id
),

ranked as (
    -- Uma mesma pessoa (customer_unique_id) pode ter vários pedidos, cada um
    -- com seu próprio customer_id e, às vezes, com endereços diferentes.
    -- O row_number numera os pedidos de cada pessoa do mais recente (rn = 1)
    -- para o mais antigo:
    --   - purchased_at desc: a compra mais recente vem primeiro;
    --   - nulls last: pedidos sem data ficam por último, para nunca serem
    --     escolhidos no lugar de um pedido com data;
    --   - order_id desc: desempate quando duas compras têm o mesmo horário,
    --     garantindo que o resultado seja sempre o mesmo a cada execução.
    select
        *,
        row_number() over (
            partition by customer_unique_id
            order by purchased_at desc nulls last, order_id desc
        ) as rn
    from customer_orders
),

latest_address as (
    -- Mantém só o pedido mais recente de cada pessoa (rn = 1). Assim a
    -- dimensão fica com uma linha por customer_unique_id, e o endereço
    -- (CEP, cidade, UF) é o da última compra.
    select
        customer_unique_id,
        zip_code,
        city,
        state
    from ranked
    where rn = 1
),

geo_avg as (
    select
        zip_code,
        avg(latitude)  as latitude,
        avg(longitude) as longitude
    from {{ ref('stg_bazari__geolocation') }}
    where latitude  between -33.75 and 5.27
      and longitude between -73.99 and -29.00
    group by zip_code
),

final as (
    select
        la.customer_unique_id,
        la.zip_code,
        la.city,
        la.state,
        g.latitude  as customer_latitude,
        g.longitude as customer_longitude
    from latest_address as la
    left join geo_avg as g
        on la.zip_code = g.zip_code
)

select * from final