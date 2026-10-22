with products as (

    select
        product_id,
        nullif(lower(trim(product_category_name)), '') as product_category_name,
        product_weight_g,
        product_length_cm,
        product_height_cm,
        product_width_cm
    from {{ ref('stg_bazari__products') }}

),

category_translation as (

    select
        nullif(lower(trim(product_category_name)), '') as product_category_name,
        product_category_name_english
    from {{ ref('stg_bazari__product_category_name_translation') }}

),

final as (

    select
        p.product_id,
        coalesce(
            ct.product_category_name_english,
            p.product_category_name,
            'unknown'
        ) as category_name,
        p.product_weight_g,
        p.product_length_cm,
        p.product_height_cm,
        p.product_width_cm
    from products p
    left join category_translation ct
        on p.product_category_name = ct.product_category_name

)

select * from final
