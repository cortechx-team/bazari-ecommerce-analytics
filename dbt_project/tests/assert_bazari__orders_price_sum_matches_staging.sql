-- Falha (retorna linha) se a soma de item_price_amount da fato for diferente
-- da soma de price_amount em stg_bazari__order_items. A tolerância de 0.01
-- evita falso alarme por arredondamento na soma de números decimais (double).
with fct as (
    select sum(item_price_amount) as fct_price from {{ ref('fct_bazari__orders') }}
),

src as (
    select sum(price_amount) as src_price from {{ ref('stg_bazari__order_items') }}
)

select *
from fct
cross join src
where abs(fct.fct_price - src.src_price) > 0.01
