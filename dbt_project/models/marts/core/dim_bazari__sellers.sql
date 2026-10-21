with bazari_sellers as (

-- CTE sellers
-- Uma linha por vendedor (seller_id)

SELECT 
    *
FROM {{ref("stg_bazari__sellers")}}
),

geolocation as (
-- CTE geolocation
-- buscar latitude e longitude e obter média por CEP

SELECT 
    zip_code,
    avg(latitude) AS seller_latitude,
    avg(longitude) AS seller_longitude
FROM {{ref("stg_bazari__geolocation")}}
    WHERE latitude between -33.75 AND 5.27 
    AND longitude BETWEEN -73.99 AND -29 
    GROUP BY zip_code
)

-- select final
SELECT 
    s.seller_id, 
    s.zip_code, 
    s.city, 
    s.state, 
    geo.seller_latitude, 
    geo.seller_longitude
FROM bazari_sellers s
LEFT JOIN geolocation geo 
    ON s.zip_code = geo.zip_code
