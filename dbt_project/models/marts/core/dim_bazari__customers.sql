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
    select
        *,
        row_number() over (
            partition by customer_unique_id
            order by purchased_at desc nulls last, order_id desc
        ) as rn
    from customer_orders
),

latest_address as (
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