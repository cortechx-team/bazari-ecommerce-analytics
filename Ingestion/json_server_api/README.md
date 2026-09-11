# Ingestão — API json-server (Bazari)

Extração dos dados disponibilizados pela API `bazari-server` (instância pública do [json-server](https://github.com/typicode/json-server)) para uso posterior no pipeline dbt (Staging → Intermediate → Marts) no Databricks.

## 🔗 Fonte

- **URL base:** `https://bazari-server.onrender.com`
- **Autenticação:** nenhuma necessária (API pública, sem chave/token)
- **Método utilizado:** `GET` (a API também aceita POST/PUT/PATCH/DELETE, mas não são usados nesta extração, que é apenas de leitura)

## 📦 Endpoints consumidos

| Recurso | Endpoint | Conteúdo |
|---|---|---|
| Produtos | `/products` | Dados de produtos (id, categoria, dimensões, peso, etc.) |
| Vendedores | `/sellers` | Dados de vendedores (id, cidade, estado, CEP) |
| Tradução de categoria | `/category_translation` | De-para do nome da categoria (PT → EN) |

**Parâmetros de query:** nenhum utilizado até o momento. Não foi identificada paginação nos endpoints testados (a resposta parece retornar o conjunto completo de dados em uma única chamada). 

## 🔁 Tratamento de erro / retentativa

- Até **3 tentativas** por endpoint em caso de falha (timeout, erro de conexão, status HTTP de erro).
- Espera de alguns segundos entre tentativas.
- Se todas as tentativas falharem, o endpoint é logado como falho e o script segue para o próximo recurso (não interrompe a execução inteira).

## 💾 Saída

- Formato: **JSON**, um arquivo por recurso.
- Local: pasta `output/`, na mesma pasta do script.
- Nome do arquivo: `<recurso>_<timestamp>.json` (ex: `products_20260911_153000.json`).
- Esse JSON é o formato intermediário antes da carga/leitura pelo Databricks.

## ▶️ Como executar

```bash
cd Ingestion/json_server_api
python3 extract.py
```

Dependências: `requests` (`pip install requests`).

## 📅 Frequência esperada

*A definir junto ao squad* 

## 📝 Notas

- Script único (`extract.py`) para os 3 recursos, reaproveitando a mesma lógica de requisição, retry e salvamento (evita duplicação de código).
- Próximos passos possíveis: mover extração para execução agendada/orquestrada; validar se há paginação real nos endpoints à medida que a base de dados crescer.