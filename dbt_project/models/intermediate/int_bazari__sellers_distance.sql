-- CTE 1
geo_avg as (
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
)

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
)