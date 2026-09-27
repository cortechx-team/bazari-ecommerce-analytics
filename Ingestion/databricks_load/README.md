# Carregamento de dados brutos da API na camada Raw (Databricks)

Carrega os dados extraídos da API bazari-server direto para o schema raw do Databricks.

## Destino

Os dados são salvos em: catalog `cortechx_dw`, schema `raw`, nas três tabelas (`products`, `sellers`, `category_translation`). Convertemos para DataFrame e salvamos no formato Delta.

## Fonte dos dados

A fonte é a mesma que o `extract.py` usa (`bazari-server.onrender.com`), mas aqui fazemos requisição direta — não depende do JSON gerado pelo `extract.py`.

## Tratamento de erro

Retry com 3 tentativas, e tratamento tanto de retorno em dicionário quanto em lista.

## Como executar

1. Abrir o notebook no workspace do Databricks
2. Rodar a célula do `CREATE SCHEMA IF NOT EXISTS cortechx_dw.raw` (só necessário na primeira vez)
3. Rodar o restante das células em ordem

## Validação de Integridade (Data Quality)

O script `validacao_integridade.py` realiza a auditoria dos dados recém-carregados na camada Raw para garantir que a ingestão ocorreu sem falhas antes do início da modelagem.

**Critérios avaliados:**
* **Volumetria (Contagem):** Compara o número exato de registros retornados pela API com o total salvo nas tabelas do Databricks para evitar perda de dados.
* **Unicidade:** Garante que as chaves primárias (`product_id`, `seller_id`, `product_category_name`) não sofreram duplicação durante a carga.
* **Valores Nulos:** Verifica a ausência de nulos (*Null*) nas chaves de identificação, prevenindo erros de tipagem.

**Como executar a validação:**
1. Certifique-se de que a ingestão principal foi concluída com sucesso.
2. Abra o arquivo `validacao_integridade.py` no ambiente do Databricks.
3. Execute o código e confira o log no console. O resultado esperado é o status `OK` para todos os testes nas três tabelas.

## Notas

Carga ainda roda manual, sem agendamento/orquestração. Depende também da Task 1 (banco) estar carregada em `cortechx_dw.raw` para a consolidação da Task 3 ficar completa.
