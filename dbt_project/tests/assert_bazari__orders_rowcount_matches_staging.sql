-- Falha (retorna linha) se a fato tiver número de linhas diferente de
-- stg_bazari__order_items, ou seja, se algum join multiplicou ou perdeu itens.
with fct as (
    select count(*) as fct_rows from {{ ref('fct_bazari__orders') }}
),

src as (
    select count(*) as src_rows from {{ ref('stg_bazari__order_items') }}
)

select *
from fct
cross join src
where fct.fct_rows != src.src_rows
