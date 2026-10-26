-- Falha (retorna linha) se a combinação review_id + order_id se repetir em
-- stg_bazari__order_reviews. O review_id sozinho não é único, porque a mesma
-- avaliação pode estar ligada a mais de um pedido na origem.
select
    review_id,
    order_id,
    count(*) as n_records
from {{ ref('stg_bazari__order_reviews') }}
group by review_id, order_id
having count(*) > 1
