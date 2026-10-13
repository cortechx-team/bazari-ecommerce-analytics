-- Aqui criamos uma VIEW

-- Seleção da tabela da etapa anterior staging
-- Divisão em tres
WITH
orders AS (
    SELECT *
    FROM {{ ref('stg_bazari__orders') }}
),

items_agg AS (
    SELECT
        order_id,
        COUNT(*) AS items_count,
        SUM(price_amount) AS price_amount,
        SUM(freight_amount) AS freight_amount
    FROM {{ ref('stg_bazari__order_items') }}
    GROUP BY order_id
),

payments_agg AS (
    SELECT
        order_id,
        total_payment AS payment_value,
        max_installments AS payment_installments,
        payment_type
    FROM (
        SELECT
            order_id,
            payment_type,
            SUM(payment_value) OVER (PARTITION BY order_id) AS total_payment,
            MAX(payment_installments_qty) OVER (PARTITION BY order_id) AS max_installments,
            ROW_NUMBER() OVER (
                PARTITION BY order_id
                ORDER BY payment_value DESC, payment_sequential_number
            ) AS payment_rank
        FROM {{ ref('stg_bazari__order_payments') }}
    ) AS ranked
    WHERE payment_rank = 1
)

SELECT
    o.order_id,
    o.customer_id,
    o.order_status,
    o.purchased_at,
    o.approved_at,
    o.delivered_at,
    o.estimated_delivery_date,
    i.items_count,
    i.price_amount,
    i.freight_amount,
    p.payment_value,
    p.payment_installments,
    p.payment_type
FROM orders AS o
LEFT JOIN items_agg AS i ON o.order_id = i.order_id
LEFT JOIN payments_agg AS p ON o.order_id = p.order_id