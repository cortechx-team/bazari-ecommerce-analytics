-- CTE 1
with orders as (
    select * from {{ ref('stg_bazari__orders') }}
),

-- CTE 2
reviews_ranked as (
    select
        row_number() over (
            partition by 
                order_id 
            order by review_answer_timestamp desc
        ) as row_num,
    from {{ ref('stg_bazari__order_reviews') }}
),

-- CTE 3
reviews_duduped as (
    select * from reviews_ranked rr
    where rr.row_num = 1
)

select
    o.order_id,
    /*
    o staging do orders ainda não ta na develop para as colunass abaixo
    customer_id, order_status, purchased_at

    mas acho que vai ser algo como:
    o.customer_id,
    o.order_status,
    o.puchased_at,
    */
    rr.review_id,
    rr.review_score,
    rr.review_comment_title,
    rr.review_comment_message,
    rr.review_creation_at,
    rr.review_answer_at,
    case
        when r.review_id then true
        else false
    end has_review,
    from orders o
    left join reviews_deduped rr on rr.id = o.order_id
    