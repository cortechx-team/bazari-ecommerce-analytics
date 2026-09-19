Carregamento de dados Brutos da API na camada Raw (Databricks)

Carregar os dados extraidos da API bazari-server direto para o schema raw 
do databricks

Os dados estão salvos em: catalog/:cortecx_dw, schema 'raw' onde se encontra
as três tabelas (produtos, sellers e category_translation).
Convertemos para dataframe e salvamos na forma Delta.

# Carregamento de dados brutos da API na camada Raw (Databricks)

Carrega os dados extraídos da API bazari-server direto para o schema raw do Databricks.

## Destino

Os dados são salvos em: catalog `cortecx_dw`, schema `raw`, nas três tabelas (`products`, `sellers`, `category_translation`). Convertemos para DataFrame e salvamos no formato Delta.

## Fonte dos dados

A fonte é a mesma que o `extract.py` usa (`bazari-server.onrender.com`), mas aqui fazemos requisição direta — não depende do JSON gerado pelo `extract.py`.

## Tratamento de erro

Retry com 3 tentativas, e tratamento tanto de retorno em dicionário quanto em lista.

## Como executar

1. Abrir o notebook no workspace do Databricks
2. Rodar a célula do `CREATE SCHEMA IF NOT EXISTS cortecx_dw.raw` (só necessário na primeira vez)
3. Rodar o restante das células em ordem

## Notas

Carga ainda roda manual, sem agendamento/orquestração. Depende também da Task 1 (banco) estar carregada em `cortecx_dw.raw` para a consolidação da Task 3 ficar completa.A fonte de dados é a mesma que o extract.py usa `bazari-server.onrender.com',
, mas aqui fazemos requisição direta que não depende do json do extract.py.

Existe tratamente de erro, um retry com 3 tentativas e tratamento de tanto 
dicionário como de lista.

Como executar:
Abrir o notebook no workspace do databricks
 e rodar a célula do `CREATE SCHEMA IF NOT EXISTS cortecx_dw.raw`
 (só necessário na primeira vez),
 depois rodar o restante das células em ordem.

