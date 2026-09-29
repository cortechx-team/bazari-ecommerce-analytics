-- Import the raw data from the customers table on the schema raw
with source as (
    select * from {{ source('bazari_raw', 'customers') }}
),

renamed as (
    select distinct -- The distinct function removes the identical lines
        customer_id,
        customer_unique_id,

        /* ZIP code as a 5-digit string: the source bigint stripped the leading
           zero, so lpad restores the prefix to the 5-digit format */
        lpad(cast(customer_zip_code_prefix as string), 5, '0') as customer_zip_code_prefix,

        -- Convert city names to uppercase and trim leading and trailing spaces.
        trim(upper(customer_city)) as customer_city,
        trim(customer_state)       as customer_state

    from source
)

select * from renamed