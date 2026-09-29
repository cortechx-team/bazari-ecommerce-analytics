with source as (

    select * from {{ source('bazari_raw', 'order_reviews') }}

),

renamed as (

    select
        -- Chaves (PKs e FKs)
        cast(review_id as string) as review_id,
        cast(order_id as string) as order_id,

        -- Atributos e Categorias
        cast(review_score as integer) as review_score,
        trim(cast(review_comment_title as string)) as review_comment_title,
        trim(cast(review_comment_message as string)) as review_comment_message,

        -- Datas e Horários
        cast(review_creation_date as timestamp) as review_creation_date,
        cast(review_answer_timestamp as timestamp) as review_answer_timestamp

    from source

),

