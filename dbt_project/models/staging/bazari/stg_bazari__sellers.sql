with source as (

    select * from {{ source('bazari_raw', 'sellers') }}

),

renamed as (

    select
        -- Chaves (PKs e FKs)
        cast(seller_id as string) as id_seller,

        -- Atributos e Categorias
        cast(seller_zip_code_prefix as string) as ds_cep,
        trim(cast(seller_city as string)) as ds_cidade,
        trim(cast(seller_state as string)) as ds_estado

    from source

)

select * from renamed