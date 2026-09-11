import os
import requests
from dotenv import load_dotenv
from supabase import Client, create_client

# Lê o .env e joga os valores na memória
load_dotenv()

# Obtém os valores das variáveis
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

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