with dim as (
    select count(*) as dim_rows
    from {{ ref('dim_bazari__customers') }}
),

src as (
    select count(distinct customer_unique_id) as src_distinct_customers
    from {{ ref('stg_bazari__customers') }}
)

select
    dim.dim_rows,
    src.src_distinct_customers
from dim
cross join src
where dim.dim_rows != src.src_distinct_customers