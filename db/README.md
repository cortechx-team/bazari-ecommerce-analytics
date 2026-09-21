# Ingestão de Dados — Supabase → Camada Raw (Bazari)

## 1. Visão Geral

Este módulo contém os scripts responsáveis pela **extração completa (full load)** de todas as tabelas expostas pela API REST do Supabase e pela persistência dos dados brutos em formato Parquet na camada **Raw** (`db/data/`).

O fluxo é composto por dois scripts Python que trabalham em conjunto:

| Script | Responsabilidade |
|---|---|
| `db/extract/db_connection.py` | Carrega as credenciais, inicializa o cliente Supabase, expõe a descoberta dinâmica de tabelas (`list_tables()`) e a extração paginada com paralelismo (`fetch_all_rows()`). |
| `db/extract/extract_tables.py` | Importa `fetch_all_rows` e `list_tables` → descobre tabelas → extrai cada uma em paralelo (até 4 tabelas simultâneas) → salva em Parquet (`db/data/`) → imprime resumo com tempo de execução. |

### Fluxo resumido

```text
┌──────────────────────┐    REST API / SDK (paginado)    ┌──────────────────────┐
│  PostgreSQL/Supabase │  ────────────────────────────►  │  Camada Raw (Parquet)│
│  (Origem - Cloud)    │  supabase-py + requests +       │  db/data/*.parquet   │
└──────────────────────┘  ThreadPoolExecutor (paralelo)  └──────────────────────┘
```

### Contexto no projeto

Esta é a **primeira task técnica** do projeto Bazari (Analytics — CortechX), executada na **semana 4** após o levantamento de requisitos. A extração serve de pré-requisito para a carga dos dados no Databricks nas etapas seguintes.

**Etapa do pipeline:** Ingestão

---

## 2. Origem e Destino

### Origem (Source)

| Atributo | Valor |
|---|---|
| **Banco de Dados** | PostgreSQL gerenciado pelo Supabase |
| **Protocolo de Acesso** | HTTPS — API REST do Supabase (PostgREST) |
| **Método de Leitura** | SDK `supabase-py` com **paginação paralela** (`.table().select("*").range(start, end).execute()` via `ThreadPoolExecutor`, páginas de 1 000 registros, até 5 threads simultâneas por tabela) |
| **Descoberta de Tabelas** | Dinâmica, via endpoint REST `GET /rest/v1/` (campo `definitions` do OpenAPI spec) |
| **Tipo de Carga** | Full Load — `SELECT *` de cada tabela |

### Destino (Target)

| Atributo | Valor |
|---|---|
| **Camada** | Raw (dados brutos, sem transformação) |
| **Formato** | Parquet |
| **Diretório Local** | `db/data/` (criado automaticamente pelo script caso não exista) |
| **Nomenclatura dos Arquivos** | `<nome_da_tabela>.parquet` |

> **Nota:** O diretório `db/data/` está incluído no `.gitignore` (regra `data*`), garantindo que arquivos com dados brutos **não sejam versionados** no repositório.

---

## 3. Pré-requisitos

### 3.1 Ambiente Python

- **Python** 3.8+
- Dependências listadas em `requirements.txt`:
  ```
  pandas
  python-dotenv
  supabase
  requests
  pyarrow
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

> ⚠️ **Segurança:** O arquivo `.env` está no `.gitignore` e **nunca** deve ser commitado. Compartilhe credenciais apenas por canais seguros da squad. O script valida a presença dessas variáveis e lança `ValueError` caso estejam ausentes.

---

## 4. Como Executar

### 4.1 Execução Local

```bash
# 1. Ative o ambiente virtual
source venv/bin/activate

# 2. Execute o script de extração a partir da raiz do repositório
python -m db.extract.extract_tables
```

### 4.2 Saída Esperada

O script utiliza `logging` para imprimir no terminal a lista de tabelas encontradas e, para cada uma, o tempo de extração, total de linhas e colunas:

```text
2026-09-15 10:32:01 [INFO] Tabelas encontradas: ['orders', 'customers', 'products', ...]
2026-09-15 10:32:04 [INFO] [1.23] customers: 320 linhas, 8 colunas
2026-09-15 10:32:06 [INFO] [2.87] products: 85 linhas, 6 colunas
2026-09-15 10:32:09 [INFO] [5.41] orders: 1500 linhas, 12 colunas
...
2026-09-15 10:32:09 [INFO] Tempo total de execução: 8.12 segundos
```

Os arquivos Parquet são salvos em `db/data/`:

```text
db/data/
├── orders.parquet
├── customers.parquet
├── products.parquet
└── ...
```

### 4.3 Ordem de Execução dos Scripts

| Etapa | Arquivo | O que acontece |
|---|---|---|
| 1 | `db_connection.py` | Carrega `.env` → valida variáveis → inicializa o cliente `supabase` → expõe `list_tables()` e `fetch_all_rows()` |
| 2 | `extract_tables.py` | Importa `fetch_all_rows` e `list_tables` → descobre tabelas → extrai cada uma em paralelo (até 4 simultâneas) → salva em Parquet → imprime resumo com tempos |

> **Nota:** Não é necessário executar `db_connection.py` separadamente; ele é importado automaticamente por `extract_tables.py`.

---

## 5. Estrutura dos Dados

### 5.1 Tabelas Extraídas

A descoberta de tabelas é **dinâmica** — o script consulta o schema OpenAPI do Supabase em tempo de execução e extrai **todas** as tabelas públicas disponíveis, sem necessidade de listá-las manualmente.

Para verificar quais tabelas estão disponíveis sem executar a extração completa:

```python
from db.extract.db_connection import list_tables
print(list_tables())
```

### 5.2 Características da Extração

| Característica | Detalhe |
|---|---|
| **Modo de carga** | Full Load (carga completa — todos os registros) |
| **Paralelismo de páginas** | Até 5 threads simultâneas por tabela, páginas de 1 000 registros (`ThreadPoolExecutor`) |
| **Paralelismo de tabelas** | Até 4 tabelas extraídas simultaneamente (`ThreadPoolExecutor`) |
| **Retry** | Progressivo — até 3 tentativas por página com espera crescente (2 s, 4 s, 6 s) |
| **Filtros aplicados** | Nenhum — `select("*")` sem cláusula `WHERE` |
| **Transformações** | Nenhuma — dados brutos convertidos diretamente para DataFrame |
| **Formato de saída** | Parquet (via `pandas.DataFrame.to_parquet()`) |

---

## 6. Estrutura de Arquivos do Módulo

```text
db/
├── README.md                  # ← Este documento
├── data/                      # Diretório de saída (camada Raw, ignorado pelo Git)
│   ├── orders.parquet
│   ├── customers.parquet
│   └── ...
└── extract/
    ├── __init__.py            # Marca o diretório como pacote Python
    ├── db_connection.py       # Conexão com Supabase, descoberta de tabelas e extração paginada
    └── extract_tables.py      # Script principal — orquestra extração paralela e salva em Parquet
```

---

## 7. Detalhamento Técnico dos Scripts

### `db_connection.py`

- Carrega variáveis de ambiente do `.env` via `python-dotenv`.
- **Valida** que `SUPABASE_URL` e `SUPABASE_KEY` estão definidas, lançando `ValueError` caso contrário.
- Inicializa o cliente Supabase (`supabase-py`) com as credenciais validadas.
- Configura `logging` para registrar eventos com timestamp e nível de severidade.
- Expõe a função `list_tables()` que realiza um `GET` autenticado ao endpoint raiz da API REST (`/rest/v1/`) e retorna a lista de nomes de tabelas a partir da especificação OpenAPI (`definitions`).
- Expõe a função `fetch_page(table_name, start, end)` que busca uma página de registros via `supabase.table().select("*").range(start, end).execute()`, com **retry progressivo** (até 3 tentativas, espera crescente de 2 s).
- Expõe a função `fetch_all_rows(table_name, page_size=1000, max_workers=5)` que:
  1. Descobre o total de linhas via header `Content-Range` (requisição com `Range: 0-0` e `Prefer: count=exact`).
  2. Calcula o número de páginas necessárias.
  3. Dispara as buscas em **paralelo** usando `ThreadPoolExecutor` (até 5 threads simultâneas).
  4. Junta todas as páginas na ordem correta e retorna a lista completa de registros.

### `extract_tables.py`

- Cria o diretório `db/data/` caso não exista (`os.makedirs` com `exist_ok=True`).
- Importa `fetch_all_rows` e `list_tables` de `db.extract.db_connection` (caminho absoluto a partir da raiz do repositório).
- Invoca `list_tables()` para obter dinamicamente os nomes de todas as tabelas.
- Define `process_tables(table_title)` que extrai uma tabela, converte em DataFrame, salva como Parquet e retorna métricas (linhas, colunas, tempo, erro).
- Usa `ThreadPoolExecutor` com até **4 workers** para processar múltiplas tabelas em paralelo, combinando com a paginação paralela interna de `fetch_all_rows` (estratégia de paralelismo em dois níveis).
- Registra via `logging` o resultado de cada tabela (com tempo de execução) e o tempo total ao final.

### Estratégia de Paralelismo

O pipeline combina duas camadas de paralelismo:

```text
┌─────────────────────────────────────────────────────┐
│  extract_tables.py — ThreadPoolExecutor (4 workers) │
│                                                     │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐ │
│  │ Tabela A│  │ Tabela B│  │ Tabela C│  │Tabela D│ │
│  └────┬────┘  └────┬────┘  └────┬────┘  └───┬────┘ │
│       │            │            │            │      │
│       ▼            ▼            ▼            ▼      │
│  fetch_all_rows — ThreadPoolExecutor (5 workers)    │
│  (paginação paralela dentro de cada tabela)         │
└─────────────────────────────────────────────────────┘
```

---

## 8. Critérios de Aceite

| Critério | Status |
|---|---|
| Conexão com o banco estabelecida com sucesso (credenciais testadas) | ✅ |
| Todas as tabelas relevantes extraídas | ✅ |
| Extração documentada (método/script usado, para reprodutibilidade) | ✅ |
| Sem credenciais commitadas no repositório | ✅ |

---

## 9. Troubleshooting

| Problema | Causa provável | Solução |
|---|---|---|
| `ValueError: A variável de ambiente 'SUPABASE_URL' não está definida` | Variáveis `SUPABASE_URL` ou `SUPABASE_KEY` não definidas no `.env` | Verifique se o arquivo `.env` existe na raiz e contém os valores corretos |
| `requests.exceptions.HTTPError: 401` | Chave de API inválida ou expirada | Gere uma nova chave no painel do Supabase e atualize o `.env` |
| `ModuleNotFoundError: No module named 'supabase'` | Dependências não instaladas | Execute `pip install -r requirements.txt` |
| `ModuleNotFoundError: No module named 'db.extract'` | Script executado fora da raiz do repositório | Execute com `python -m db.extract.extract_tables` a partir da raiz |
| Script não encontra tabelas (lista vazia) | Nenhuma tabela exposta na API REST | Verifique as permissões RLS (Row Level Security) e se as tabelas estão no schema `public` |
| Arquivo `.parquet` não gerado para uma tabela | Erro durante a extração (timeout, permissão) | Verifique o log — erros por tabela são registrados individualmente com a mensagem de exceção |