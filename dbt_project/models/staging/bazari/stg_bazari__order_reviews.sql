with source as (

    select * from {{ source('bazari_raw', 'order_reviews') }}

),

renamed as (

    select
        -- Chaves: Garantidas como texto (string)
        cast(review_id as string) as review_id,
        cast(order_id as string) as order_id,

        -- Atributos e Comentários: Nota convertida para número inteiro; títulos e mensagens limpos de espaços nas extremidades com trim()
        cast(review_score as integer) as review_score,
        trim(cast(review_comment_title as string)) as review_comment_title,
        trim(cast(review_comment_message as string)) as review_comment_message,

        -- Datas e Horários: Convertidos para timestamp para preservar a precisão de data e hora
        cast(review_creation_date as timestamp) as review_creation_date,
        cast(review_answer_timestamp as timestamp) as review_answer_timestamp

    from source

)

-- Aplica DISTINCT para eliminar apenas as linhas que forem 100% idênticas (cópias exatas de todas as colunas)
select distinct
    review_id,
    order_id,
    review_score,
    review_comment_title,
    review_comment_message,
    review_creation_date,
    review_answer_timestamp
from renamed


