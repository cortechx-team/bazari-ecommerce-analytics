SELECT order_id, payment_sequential_number, count(*) as qtd
from {{ref("stg_bazari__order_payments")}}
group by order_id, payment_sequential_number
having count(*) > 1