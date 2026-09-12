# Ingestão de Dados — Supabase → Camada Raw (Bazari)

## 1. Visão Geral

Este módulo contém os scripts responsáveis pela **extração completa (full load)** de todas as tabelas expostas pela API REST do Supabase e pela persistência dos dados brutos em formato CSV na camada **Raw** (`db/data/`).

O fluxo é composto por dois scripts Python que trabalham em conjunto:

| Script | Responsabilidade |
|---|---|
| `db/extract/db_connection.py` | Carrega as credenciais, inicializa o cliente Supabase, expõe a descoberta dinâmica de tabelas (`list_tables()`) e a extração paginada com paralelismo (`fetch_all_rows()`). |
| `db/extract/extract_tables.py` | Importa `fetch_all_rows` e `list_tables` → descobre tabelas → itera e extrai cada uma via paginação paralela → converte para DataFrame → imprime resumo (linhas × colunas). |

### Fluxo resumido

```text
┌──────────────────────┐    REST API / SDK (paginado)  ┌──────────────────────┐
│  PostgreSQL/Supabase │  ─────────────────────────►   │  Camada Raw (CSV)    │
│  (Origem - Cloud)    │  supabase-py + requests +     │  db/data/*.csv       │
└──────────────────────┘  ThreadPoolExecutor (paralelo) └──────────────────────┘
```

---

## 2. Origem e Destino

### Origem (Source)

| Atributo | Valor |
|---|---|
| **Banco de Dados** | PostgreSQL gerenciado pelo Supabase |
| **Protocolo de Acesso** | HTTPS — API REST do Supabase (PostgREST) |
| **Método de Leitura** | SDK `supabase-py` com **paginação paralela** (`.table().select("*").range(start, end).execute()` via `ThreadPoolExecutor`, páginas de 1 000 registros, até 5 threads simultâneas) |
| **Descoberta de Tabelas** | Dinâmica, via endpoint REST `GET /rest/v1/` (campo `definitions` do OpenAPI spec) |
| **Tipo de Carga** | Full Load — `SELECT *` de cada tabela |

### Destino (Target)

| Atributo | Valor |
|---|---|
| **Camada** | Raw (dados brutos, sem transformação) |
| **Formato** | CSV |
| **Diretório Local** | `db/data/` (criado automaticamente pelo script caso não exista) |
| **Nomenclatura dos Arquivos** | Saída no console para validação (linhas e colunas por tabela) |

> **Nota:** O diretório `db/data/` está incluído no `.gitignore` (regra `data*`), garantindo que arquivos CSV com dados brutos **não sejam versionados** no repositório.

---

## 3. Pré-requisitos

### 3.1 Ambiente Python

- **Python** 3.8+
- Dependências listadas em `requirements.txt`:
  ```
  pandas
  dotenv
  supabase
  requests
  ```

### 3.2 Instalação das dependências

```bash
# Na raiz do repositório
python -m venv venv
source venv/bin/activate        # Linux/Mac
# venv\Scripts\activate          # Windows

pip install -r requirements.txt
```

### 3.3 Configuração das Credenciais

As credenciais de acesso ao Supabase são gerenciadas via **variáveis de ambiente** carregadas de um arquivo `.env` na raiz do projeto.

1. Copie o template de variáveis:
   ```bash
   cp .env.example .env
   ```

2. Edite o arquivo `.env` e preencha com as credenciais reais:
   ```dotenv
   SUPABASE_URL=https://<seu-projeto>.supabase.co
   SUPABASE_KEY=<sua-chave-de-api>
   ```

| Variável | Descrição |
|---|---|
| `SUPABASE_URL` | URL base do projeto Supabase (formato: `https://<id>.supabase.co`) |
| `SUPABASE_KEY` | Chave de API (anon key ou service_role key) para autenticação no Supabase |

> ⚠️ **Segurança:** O arquivo `.env` está no `.gitignore` e **nunca** deve ser commitado. Compartilhe credenciais apenas por canais seguros da squad.

---

## 4. Como Executar

### 4.1 Execução Local

```bash
# 1. Ative o ambiente virtual
source venv/bin/activate

# 2. Navegue até o diretório de extração
cd db/extract/

# 3. Execute o script de extração
python extract_tables.py
```

### 4.2 Saída Esperada

O script imprime no terminal a lista de tabelas encontradas e, para cada uma, o total de linhas e colunas extraídos:

```text
Tabelas encontradas: ['orders', 'customers', 'products', ...]

orders: 1500 linhas, 12 colunas
customers: 320 linhas, 8 colunas
products: 85 linhas, 6 colunas
...
```

### 4.3 Ordem de Execução dos Scripts

| Etapa | Arquivo | O que acontece |
|---|---|---|
| 1 | `db_connection.py` | Carrega `.env` → inicializa o cliente `supabase` → expõe `list_tables()` e `fetch_all_rows()` |
| 2 | `extract_tables.py` | Importa `fetch_all_rows` e `list_tables` → descobre tabelas → itera e extrai cada uma via paginação paralela → converte para DataFrame → imprime resumo |

> **Nota:** Não é necessário executar `db_connection.py` separadamente; ele é importado automaticamente por `extract_tables.py`.

---

## 5. Estrutura dos Dados

### 5.1 Tabelas Extraídas

A descoberta de tabelas é **dinâmica** — o script consulta o schema OpenAPI do Supabase em tempo de execução e extrai **todas** as tabelas públicas disponíveis, sem necessidade de listá-las manualmente.

As tabelas específicas do projeto Bazari dependem do schema configurado no Supabase. Para verificar quais tabelas estão disponíveis sem executar a extração completa, utilize:

```python
from db_connection import list_tables
print(list_tables())
```

### 5.2 Características da Extração

| Característica | Detalhe |
|---|---|
| **Modo de carga** | Full Load (carga completa — todos os registros) |
| **Paginação** | Paralela — páginas de 1 000 registros, até 5 threads simultâneas (`ThreadPoolExecutor`) |
| **Retry** | Progressivo — até 3 tentativas por página com espera crescente (2 s, 4 s, 6 s) |
| **Filtros aplicados** | Nenhum — `select("*")` sem cláusula `WHERE` |
| **Transformações** | Nenhuma — dados brutos convertidos diretamente para DataFrame |
| **Formato intermediário** | `pandas.DataFrame` (em memória) |
| **Saída** | Console (resumo de linhas × colunas por tabela) |

---

## 6. Estrutura de Arquivos do Módulo

```text
db/
├── README.md                  # ← Este documento
├── data/                      # Diretório de saída (camada Raw, ignorado pelo Git)
└── extract/
    ├── __init__.py            # Marca o diretório como pacote Python
    ├── db_connection.py       # Conexão com Supabase e descoberta de tabelas
    └── extract_tables.py      # Script principal de extração
```

---

## 7. Detalhamento Técnico dos Scripts

### `db_connection.py`

- Carrega variáveis de ambiente do `.env` via `python-dotenv`.
- Inicializa o cliente Supabase (`supabase-py`) com `SUPABASE_URL` e `SUPABASE_KEY`.
- Expõe a função `list_tables()` que realiza um `GET` autenticado ao endpoint raiz da API REST (`/rest/v1/`) e retorna a lista de nomes de tabelas a partir da especificação OpenAPI (`definitions`).
- Expõe a função `fetch_page(table_name, start, end)` que busca uma página de registros via `supabase.table().select("*").range(start, end).execute()`, com **retry progressivo** (até 3 tentativas, espera crescente de 2 s).
- Expõe a função `fetch_all_rows(table_name, page_size=1000, max_workers=5)` que:
  1. Descobre o total de linhas via header `Content-Range` (requisição `HEAD`-like com `Range: 0-0` e `Prefer: count=exact`).
  2. Calcula o número de páginas necessárias.
  3. Dispara as buscas em **paralelo** usando `ThreadPoolExecutor` (até 5 threads simultâneas).
  4. Junta todas as páginas na ordem correta e retorna a lista completa de registros.

### `extract_tables.py`

- Cria o diretório `db/data/` caso não exista (`os.makedirs` com `exist_ok=True`).
- Importa `fetch_all_rows` e `list_tables` de `db_connection` (não importa mais o client `supabase` diretamente).
- Invoca `list_tables()` para obter dinamicamente os nomes de todas as tabelas.
- Para cada tabela, chama `fetch_all_rows(table_name)` que extrai todos os registros com paginação paralela.
- Converte o resultado em `pandas.DataFrame` e imprime um resumo no console.

---

## 8. Troubleshooting

| Problema | Causa provável | Solução |
|---|---|---|
| `TypeError: expected str, got NoneType` ao inicializar o cliente | Variáveis `SUPABASE_URL` ou `SUPABASE_KEY` não definidas | Verifique se o arquivo `.env` existe na raiz e contém os valores corretos |
| `requests.exceptions.HTTPError: 401` | Chave de API inválida ou expirada | Gere uma nova chave no painel do Supabase e atualize o `.env` |
| `ModuleNotFoundError: No module named 'supabase'` | Dependências não instaladas | Execute `pip install -r requirements.txt` |
| Script não encontra tabelas (lista vazia) | Nenhuma tabela exposta na API REST | Verifique as permissões RLS (Row Level Security) e se as tabelas estão no schema `public` |

---
