-- Falha (retorna linha) se a fato tiver número de linhas diferente de
-- stg_bazari__orders, ou seja, se algum join multiplicou ou perdeu pedidos.
with fct as (
    select count(*) as fct_rows from {{ ref('fct_bazari__deliveries') }}
),

src as (
    select count(*) as src_rows from {{ ref('stg_bazari__orders') }}
)

select *
from fct
cross join src
where fct.fct_rows != src.src_rows
