with source as(
    select * from {{source('bazari_raw', 'category_translation')}}
),

renamed as (

    select 
        lower(trim(cast(product_category_name as string))) as product_category_name,
        lower(trim(cast(product_category_name_english as string))) as product_category_name_english
    from source
)

select * from  renamed