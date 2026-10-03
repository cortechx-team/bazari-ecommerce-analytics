{{ config(schema='staging') }}

with source as (

    select * from {{ source('bazari_raw', 'products') }}

),

renamed as (

    select
        -- Chave Primária
        cast(product_id as string) as product_id,

        -- Atributos e Categoria
        trim(cast(product_category_name as string)) as product_category_name,
        cast(product_name_lenght as integer) as product_name_length,
        cast(product_description_lenght as integer) as product_description_length,
        coalesce(cast(product_photos_qty as integer), 0) as product_photos_qty,

        -- Dimensões e Peso
        cast(product_weight_g as integer) as product_weight_g,
        cast(product_length_cm as integer) as product_length_cm,
        cast(product_height_cm as integer) as product_height_cm,
        cast(product_width_cm as integer) as product_width_cm

    from source

)

select * from renamed
