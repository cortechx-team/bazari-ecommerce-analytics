with source as (

    select * from {{ source('bazari_raw', 'sellers') }}

),

renamed as (

    select
        -- Chaves (PKs e FKs)
        cast(seller_id as string) as seller_id,

        -- Atributos e Categorias
        cast(seller_zip_code_prefix as string) as cep_ds,
        trim(cast(seller_city as string)) as cidade_ds,
        trim(cast(seller_state as string)) as estado_ds

    from source

)

select * from renamed