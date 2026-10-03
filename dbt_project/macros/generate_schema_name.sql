{#
  Mantém o schema definido no model/dbt_project.yml sem concatenar o schema do
  profile. Exemplo: +schema: staging gera cortechx_dw.staging, não raw_staging.
#}
{% macro generate_schema_name(custom_schema_name, node) -%}
    {%- if custom_schema_name is none -%}
        {{ target.schema }}
    {%- else -%}
        {{ custom_schema_name | trim }}
    {%- endif -%}
{%- endmacro %}
