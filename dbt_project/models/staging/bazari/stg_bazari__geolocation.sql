with source as (
    select * from {{ source('bazari_raw', 'geolocation') }}
),

renamed as (
    select
        -- Identificadores
        lpad(cast(geolocation_zip_code_prefix as string), 5, '0') as zip_code,

        -- Coordenadas (convertidas para números com decimais)
        cast(geolocation_lat as float64) as latitude,
        cast(geolocation_lng as float64) as longitude,

        -- Padronização de strings (trim para remover espaços e lower/upper)
        trim(lower(geolocation_city)) as city,
        trim(upper(geolocation_state)) as state

        /*
        NOTA SOBRE A CHAVE: A coluna zip_code possui linhas repetidas 
        na origem (múltiplas coordenadas para o mesmo prefixo de CEP). 
        Como a camada Staging não deve conter regras de negócio/desduplicação, 
        isso será tratado nas camadas seguintes.
        */

    from source
)

select * from renamed
