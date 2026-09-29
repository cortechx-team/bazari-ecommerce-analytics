-- CTE 1: 'source'
-- Consome os dados brutos da tabela 'order_reviews' definida na fonte 'bazari_raw' (Databricks: cortechx_dw.raw.order_reviews)
with source as (

    select * from {{ source('bazari_raw', 'order_reviews') }}

),

-- CTE 2: 'renamed'
-- Realiza a conversão explícita de tipos (casts), padronização dos nomes de colunas em snake_case (inglês) e limpeza de strings (trim)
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

),

-- CTE 3: 'deduplicated'
-- Remove duplicatas funcionais: avaliações com mesmo pedido (order_id) e mesmo conteúdo (nota, título, mensagem)
-- mas com review_id e/ou timestamps diferentes — provavelmente causadas por bug de submissão dupla na plataforma.
-- A lógica mantém a versão mais recente (maior review_answer_timestamp) e descarta as demais.
-- IMPORTANTE: avaliações do mesmo pedido com conteúdo genuinamente diferente (nota ou comentário distinto) são PRESERVADAS,
-- pois representam avaliações distintas feitas pelo cliente em momentos diferentes.
deduplicated as (

    select
        *,
        -- PARTITION BY: agrupa por pedido + conteúdo da avaliação (sem levar datas em conta)
        -- ORDER BY: dentro de cada grupo, prioriza a resposta mais recente
        -- row_number(): atribui 1 para a linha mais recente e 2, 3... para as duplicatas funcionais
        row_number() over (
            partition by
                order_id,
                review_score,
                review_comment_title,
                review_comment_message
            order by review_answer_timestamp desc
        ) as row_num
    from renamed

)

-- Seleção Final:
-- Mantém apenas row_num = 1, ou seja, uma linha por combinação de (order_id + conteúdo),
-- eliminando as duplicatas funcionais sem descartar avaliações legítimas diferentes
select
    review_id,
    order_id,
    review_score,
    review_comment_title,
    review_comment_message,
    review_creation_date,
    review_answer_timestamp
from deduplicated
where row_num = 1



