{#
  MACRO: generate_schema_name
  ----------------------------
  POR QUE ESSE MACRO EXISTE:

  Por padrão, o dbt constrói o nome do schema final concatenando dois valores:
    schema_do_profile (definido no profiles.yml) + "_" + schema_do_modelo (definido via +schema no dbt_project.yml)

  Exemplo sem este macro:
    profile schema = "raw"
    model schema   = "staging"
    resultado      = "raw_staging"  ← schema indesejado criado automaticamente

  Esse comportamento existe para evitar conflitos em ambientes compartilhados,
  mas no projeto Bazari queremos que cada camada use seu próprio schema fixo
  (raw, staging, intermediate, marts) sem prefixos adicionais.

  O QUE ESTE MACRO FAZ:
  Sobrescreve o comportamento padrão do dbt. A lógica é:
    - Se o modelo NÃO tem um schema customizado definido → usa o schema padrão do profile (target.schema)
    - Se o modelo TEM um schema customizado definido   → usa exatamente esse nome, sem concatenar nada

  Resultado com este macro:
    profile schema = "raw"
    model schema   = "staging"
    resultado      = "staging"  ← schema correto ✅

  REFERÊNCIA: https://docs.getdbt.com/docs/build/custom-schemas
#}

{% macro generate_schema_name(custom_schema_name, node) -%}
    {%- if custom_schema_name is none -%}
        {{ target.schema }}
    {%- else -%}
        {{ custom_schema_name | trim }}
    {%- endif -%}
{%- endmacro %}
