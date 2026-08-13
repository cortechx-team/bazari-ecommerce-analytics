# dbt Models

Estrutura de modelagem modular em dbt para o e-commerce Bazari:

- `staging/`: Limpeza inicial, renomeação de colunas, deduplicação (ex: `review_id`) e conversão de tipos de dados das tabelas brutas.
- `intermediate/`: Joins, agregações intermediárias e regras de negócio reutilizáveis.
- `marts/`: Modelos dimensionais finais e tabelas fato prontos para consumo pelos Dashboards e Machine Learning.
