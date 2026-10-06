-- CTE 1
with orders as (
    select * from {{ ref('stg_bazari__orders') }}
),

-- CTE 2
reviews_ranked as (
    select *,
        row_number() over (
            partition by 
                order_id 
            order by review_answer_at desc
        ) as row_num
    from {{ ref('stg_bazari__order_reviews') }}
),

-- CTE 3
reviews_deduped as (
    select * from reviews_ranked
    where row_num = 1
)

select
    o.order_id,
    o.customer_id,
    o.order_status,
    o.purchased_at,
    r.review_id,
    r.review_score,
    r.review_comment_title,
    r.review_comment_message,
    r.review_creation_at,
    r.review_answer_at,
    case
        when r.review_id is not null then true
        else false
    end as has_review
    from orders o
    left join reviews_deduped r on r.order_id = o.order_id
    