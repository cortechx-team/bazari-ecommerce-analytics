import os
import math
import time
import logging
import requests
from concurrent.futures import ThreadPoolExecutor, as_completed
from dotenv import load_dotenv
from supabase import Client, create_client

# Configuração do logging
logging.basicConfig(
    level=logging.INFO,  # aqui é definido o nível de logging para que se possa exibir a mensagem
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

# Lê o .env e joga os valores na memória
load_dotenv()

# Obtém os valores das variáveis
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Validação das variáveis de ambiente essenciais
if not SUPABASE_URL:
    raise ValueError("A variável de ambiente 'SUPABASE_URL' não está definida. Verifique o arquivo .env.")
if not SUPABASE_KEY:
    raise ValueError("A variável de ambiente 'SUPABASE_KEY' não está definida. Verifique o arquivo .env.")

# Cria e exporta o cliente
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def list_tables():
    """Lista todas as tabelas disponíveis via API REST do Supabase."""
    response = requests.get(
        f"{SUPABASE_URL}/rest/v1/",
        headers={
            "apikey": SUPABASE_KEY,
            "Authorization": f"Bearer {SUPABASE_KEY}"
        }
    )
    response.raise_for_status()
    spec = response.json()
    return list(spec.get("definitions", {}).keys())

def fetch_page(table_name: str, start: int, end: int, max_retries: int = 3) -> list:
    """Busca uma página de dados de uma tabela, com retry em caso de falha."""
    for attempt in range(max_retries):
        try:
            result = supabase.table(table_name).select("*").range(start, end).execute()
            return result.data
        except Exception:
            if attempt < max_retries - 1:
                # Espera progressiva: 2s, 4s, 6s...
                time.sleep(2 * (attempt + 1))
            else:
                raise

def fetch_all_rows(table_name: str, page_size: int = 1000, max_workers: int = 5) -> list:
    """Busca todas as linhas de uma tabela usando paginação paralela."""

    # Primeiro, descobre o total de linhas com uma requisição leve
    response = requests.get(
        f"{SUPABASE_URL}/rest/v1/{table_name}",
        headers={
            "apikey": SUPABASE_KEY,
            "Authorization": f"Bearer {SUPABASE_KEY}",
            "Range-Unit": "items",
            "Range": "0-0",
            "Prefer": "count=exact"
        }
    )
    response.raise_for_status()

    # O total vem no header Content-Range: "0-0/99441"
    content_range = response.headers.get("Content-Range", "")
    total_rows = int(content_range.split("/")[-1])

    if total_rows == 0:
        return []

    # Calcula quantas páginas são necessárias
    total_pages = math.ceil(total_rows / page_size)

    # Dispara as páginas em paralelo (máximo 5 simultâneas)
    all_rows = [None] * total_pages

    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {}
        for page in range(total_pages):
            start = page * page_size
            end = start + page_size - 1
            future = executor.submit(fetch_page, table_name, start, end)
            futures[future] = page

        for future in as_completed(futures):
            page_index = futures[future]
            all_rows[page_index] = future.result()

    # Junta todas as páginas na ordem correta
    return [row for page_data in all_rows for row in page_data]