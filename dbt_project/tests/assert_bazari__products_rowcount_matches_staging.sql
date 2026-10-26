with dim as (
    select count(*) as dim_rows from {{ ref('dim_bazari__products') }}
),

src as (
    select count(*) as src_rows from {{ ref('stg_bazari__products') }}
)

select *
from dim
cross join src
where dim.dim_rows != src.src_rows
