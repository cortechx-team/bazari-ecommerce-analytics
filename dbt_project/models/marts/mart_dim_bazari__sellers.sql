
with bazari_sellers as (

-- CTE sellers
-- One row for seller (seller_id)

SELECT 
    *
FROM {{ref("stg_bazari__sellers")}}
),

geolocation as (
-- CTE geolocation
-- buscar latitude e longitude e obter média por CEP

SELECT 
    zip_code_prefix,
    avg(latitude), 
    avg(longitude)
FROM {{ref("stg_bazari__geolocation")}}
    WHERE latitude between -33.75 AND 5.27 AS seller_latitude
    AND longitude BETWEEN -73.99 AND -29 AS seller_longitude
    GROUP BY zip_code_prefix
)

-- select final
SELECT 
    s.seller_id, 
    s.zip_code, 
    s.city, 
    s.state, 
    geo.zip_code_prefix, 
    geo.seller_latitude, 
    geo.seller_longitude
-- Fórmula de Haversine (distância em KM)
    6371 * 2 * asin(sqrt(
        power(sin(radians(geo_customer.latitude - geo_seller.latitude) / 2), 2)
        + cos(radians(geo_seller.latitude)) * cos(radians(geo_customer.latitude))
        * power(sin(radians(geo_customer.longitude - geo_seller.longitude) / 2), 2)
    )) as distance_km_amount 
-- mesma formula presente no intemediate
FROM bazari_sellers s
LEFT JOIN 



-- primeiro select 
--SELECT * FROM bazari_sellers
