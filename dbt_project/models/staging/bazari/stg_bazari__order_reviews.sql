with source as (

    select * from {{ source('bazari_raw', 'order_reviews') }}

),

/*
Todos os campos da tabela:
    - review_id *
    - order_id *
    - review_score 
    - review_comment_title *
    - review_comment_message *
    - review_creation_date *
    - review_answer_timestamp

    *: já preenchi abaixo, mas ainda estão sujeitos a modificação
*/

renamed as (

    select
        -- Chaves (PKs e FKs)
        cast(review_id as string) as id_review,
        cast(order_id as string) as id_pedido,

        -- Atributos e Categorias
        trim(cast(review_comment_title as string)) as ds_titulo,
        trim(cast(review_comment_message as string)) as ds_descricao,

        -- Valores e Métricas

        -- Datas e Horários
        cast(review_creation_date as date) as dt_criacao

    from source

)

select * from renamed
