with source as (

    select * from {{ source('bazari_raw', 'sellers') }}

),

renamed as (

    select
        -- Chaves (PKs e FKs)
        cast(seller_id as string) as seller_id,

        -- Localização
        lpad(cast(seller_zip_code_prefix as string), 5, '0') as zip_code,
        initcap(trim(cast(seller_city as string))) as city,
        upper(trim(cast(seller_state as string))) as state

    from source

)

select * from renamed