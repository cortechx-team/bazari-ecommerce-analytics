-- Import the raw data from the customers table on the schema raw

with source as (
    select * from {{ source('bazari_raw', 'customers') }}
),

renamed as (
    select distinct -- The distinct function removes the identical lines
        cast(customer_id as string) as customer_id, -- The cast function change the data type of the column
        cast(customer_unique_id as string) as customer_unique_id,

        /* ZIP code as a 5-digit string: the source bigint stripped the leading
           zero, so lpad restores the prefix to the 5-digit format */

        lpad(cast(customer_zip_code_prefix as string), 5, '0') as zip_code,

        -- Convert city names to uppercase and trim leading and trailing spaces.

        trim(upper(customer_city)) as city,
        trim(upper(customer_state)) as state

    from source
)

select * from renamed