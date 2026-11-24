with valid_order_items as (
    -- Itens de pedidos válidos: exclui pedidos cancelados (canceled) e
    -- indisponíveis (unavailable), que não geraram venda de fato.
    select
        order_id,
        customer_unique_id,
        purchased_at,
        item_price_amount,
        freight_value_amount
    from {{ ref('fct_bazari__orders') }}
    where order_status not in ('canceled', 'unavailable')
),

reference_date as (
    -- Data da última compra do dataset inteiro (17/10/2018), usada como "hoje"
    -- no cálculo da recência. Com a data atual, todo mundo teria milhares de
    -- dias de recência e a métrica perderia o sentido.
    select date(max(purchased_at)) as reference_dt
    from {{ ref('stg_bazari__orders') }}
),

customer_totals as (
    -- Uma linha por pessoa. A fato de vendas está no grão de item, então
    -- pedidos são contados com count(distinct order_id), e não count(*).
    select
        customer_unique_id,
        count(distinct order_id) as total_orders_count,
        sum(item_price_amount + freight_value_amount) as ltv_total_spent_amount,
        date(max(purchased_at)) as last_purchase_dt
    from valid_order_items
    group by customer_unique_id
),

customer_metrics as (
    select
        ct.customer_unique_id,
        ct.total_orders_count,
        ct.ltv_total_spent_amount,
        ct.ltv_total_spent_amount / ct.total_orders_count as avg_ticket_amount,
        date_diff(rd.reference_dt, ct.last_purchase_dt, day) as recency_days
    from customer_totals as ct
    cross join reference_date as rd
),

customer_scores as (
    select
        *,
        -- Quintis com ntile(5): divide as pessoas em 5 grupos de tamanho igual.
        -- customer_unique_id é só desempate, para o resultado ser o mesmo a
        -- cada execução quando várias pessoas têm o mesmo valor.

        -- Recência em quintis: quem comprou mais recentemente recebe 5.
        ntile(5) over (order by recency_days desc, customer_unique_id) as recency_score,

        -- Frequência em faixas fixas, e não quintis: só ~3% das pessoas
        -- compraram mais de uma vez, então quintis ficariam quase todos iguais.
        case
            when total_orders_count = 1 then 1
            when total_orders_count = 2 then 2
            else 3
        end as frequency_score,

        -- Valor em quintis: quem gastou mais recebe 5.
        ntile(5) over (order by ltv_total_spent_amount, customer_unique_id) as monetary_score
    from customer_metrics
),

final as (
    select
        customer_unique_id,
        total_orders_count,
        ltv_total_spent_amount,
        avg_ticket_amount,
        recency_days,
        recency_score,
        frequency_score,
        monetary_score,

        -- Segmentos RFM. As regras são avaliadas em ordem: a pessoa fica no
        -- primeiro segmento cuja condição ela atende.
        case
            when frequency_score >= 2 and recency_score >= 4 then 'campeões'
            when frequency_score >= 2 then 'fiéis'
            when recency_score >= 4 and monetary_score >= 4 then 'novos de alto valor'
            when recency_score >= 4 then 'novos'
            when recency_score <= 2 and monetary_score >= 4 then 'em risco'
            when recency_score <= 2 then 'hibernando'
            else 'precisam de atenção'
        end as rfm_segment
    from customer_scores
)

select * from final
