with geo_avg as (
    -- One row per zip_code: approximate center of the zip code area.
    -- stg_bazari__geolocation has multiple coordinates per zip_code
    -- (business duplicate), so latitude and longitude are averaged.

    select
        zip_code,
        avg(latitude)  as latitude,
        avg(longitude) as longitude
    from {{ ref('stg_bazari__geolocation') }}

    -- Drop coordinates outside Brazilian territory (oceanic islands such as
    -- Fernando de Noronha included). These are geocoding errors caused by
    -- homonymous cities, e.g. Santa Maria/RJ geocoded in Argentina.

    where latitude  between -33.75 and 5.27
      and longitude between -73.99 and -29.00
    group by zip_code
),

-- CTE 2
orders as (
    -- One row per order.
    select
        order_id,
        customer_id
    from {{ ref('stg_bazari__orders') }}
),

-- CTE 3
customers as (
    -- One row per customer_id (validated: 99,441 rows, 99,441 distinct, 0 nulls).
    select
        customer_id,
        zip_code
    from {{ ref('stg_bazari__customers') }}
),

-- CTE 4
order_items_sellers as (
    -- Agregando para pegar apenas um vendedor por pedido (o primeiro)
    select
        order_id,
    -- A função min_by devolve o seller_id onde order_item é mínimo
    -- Como o order_item tem o tipo string a função cast transforma ele em inteiro
        min_by(seller_id, cast(order_item_id as int)) as seller_id
    from {{ ref('stg_bazari__order_items') }}
    group by order_id
),

-- CTE 5
sellers as (
    select
        seller_id,
        zip_code
    from {{ ref('stg_bazari__sellers') }}
)

-- Select final
select
    o.order_id,
    ois.seller_id,
    o.customer_id,
    s.zip_code as seller_zip_code,
    c.zip_code as customer_zip_code,
    geo_seller.latitude as seller_latitude,
    geo_seller.longitude as seller_longitude,
    geo_customer.latitude as customer_latitude,
    geo_customer.longitude as customer_longitude,
    
    -- Fórmula de Haversine (distância em KM)
    -- O BigQuery não tem a função radians, então a conversão de graus para
    -- radianos é feita multiplicando por pi / 180 (pi = acos(-1)).
    6371 * 2 * asin(sqrt(
        power(sin((geo_customer.latitude - geo_seller.latitude) * acos(-1) / 180 / 2), 2)
        + cos(geo_seller.latitude * acos(-1) / 180) * cos(geo_customer.latitude * acos(-1) / 180)
        * power(sin((geo_customer.longitude - geo_seller.longitude) * acos(-1) / 180 / 2), 2)
    )) as distance_km_amount

from orders o
left join customers c
    on o.customer_id = c.customer_id
left join order_items_sellers ois
    on o.order_id = ois.order_id
left join sellers s
    on ois.seller_id = s.seller_id
left join geo_avg geo_seller
    on s.zip_code = geo_seller.zip_code
left join geo_avg geo_customer
    on c.zip_code = geo_customer.zip_code

