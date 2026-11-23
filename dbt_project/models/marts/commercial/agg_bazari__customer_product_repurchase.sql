with delivered_items as (
    -- Itens de pedidos com status 'delivered': única fonte de verdade para
    -- análise de recompra, pois só pedidos entregues representam venda concluída.
    -- Como fct_bazari__orders está no grão de item, um pedido com 3 itens
    -- aparece 3 vezes; por isso a contagem de pedidos usa count(distinct order_id).
    select
        order_id,
        customer_unique_id,
        product_id
    from {{ ref('fct_bazari__orders') }}
    where order_status = 'delivered'
),

products as (
    -- Traz apenas as colunas necessárias da dimensão de produtos.
    -- Não há campo de nome de produto no dataset de origem (Olist),
    -- por isso a identificação do produto é feita pelo product_id.
    select
        product_id,
        category_name
    from {{ ref('dim_bazari__products') }}
),

enriched as (
    -- Enriquece os itens entregues com a categoria do produto.
    -- Left join para preservar itens cujo produto não esteja na dimensão
    -- (ex: produtos sem categoria cadastrada recebem category_name nula).
    select
        di.order_id,
        di.customer_unique_id,
        di.product_id,
        p.category_name
    from delivered_items as di
    left join products as p
        on di.product_id = p.product_id
),

pedidos_por_cliente as (
    -- Nível: cliente
    -- Quantos pedidos distintos entregues o cliente realizou na loja,
    -- independentemente de produto ou categoria.
    select
        customer_unique_id,
        count(distinct order_id) as pedidos_cliente_qt
    from enriched
    group by customer_unique_id
),

pedidos_por_cliente_categoria as (
    -- Nível: cliente × categoria
    -- Quantos pedidos distintos entregues o cliente fez dentro de
    -- cada categoria. Um pedido com 2 itens de categorias diferentes
    -- conta 1 vez em cada categoria.
    select
        customer_unique_id,
        category_name,
        count(distinct order_id) as pedidos_categoria_qt
    from enriched
    group by customer_unique_id, category_name
),

pedidos_por_cliente_produto as (
    -- Nível: cliente × produto
    -- Quantos pedidos distintos entregues o cliente fez comprando aquele produto.
    -- Granularidade final da tabela: uma linha por combinação cliente + produto.
    select
        customer_unique_id,
        product_id,
        count(distinct order_id) as pedidos_produto_qt
    from enriched
    group by customer_unique_id, product_id
),

final as (
    -- Junta os três níveis de agregação em uma linha por cliente × produto.
    -- Os indicadores de recorrência (true/false) são derivados das contagens:
    -- mais de 1 pedido distinto no nível = cliente recorrente naquele nível.
    select
        pcp.product_id,
        p.category_name,
        pcp.customer_unique_id,
        pcp.pedidos_produto_qt,
        pcc.pedidos_categoria_qt,
        pc.pedidos_cliente_qt,
        pcp.pedidos_produto_qt   > 1 as has_product_repurchase,
        pcc.pedidos_categoria_qt > 1 as has_category_repurchase,
        pc.pedidos_cliente_qt    > 1 as has_customer_repurchase
    from pedidos_por_cliente_produto as pcp
    left join products as p
        on pcp.product_id = p.product_id
    left join pedidos_por_cliente_categoria as pcc
        on  pcp.customer_unique_id = pcc.customer_unique_id
        and p.category_name        = pcc.category_name
    left join pedidos_por_cliente as pc
        on pcp.customer_unique_id = pc.customer_unique_id
)

select * from final
