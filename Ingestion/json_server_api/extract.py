"""
Script de Ingestão de Dados - API Bazari
Objetivo: Consumir endpoints da API (produtos, sellers, categorias) com 
resiliência (retries) e salvar os dados brutos (Raw) em formato JSON.
"""

import json
import os
from datetime import datetime
from pathlib import Path
import requests
import time

BASE_URL = os.getenv("API_BASE_URL", "https://bazari-server.onrender.com")
ENDPOINTS = ["products", "sellers", "category_translation"]
HEADERS = {"Accept": "application/json"}

# Pasta que vai armazenar os dados (caminho relativo ao arquivo do script)
OUTPUT_DIR = Path(__file__).parent / "output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

MAX_RETRIES = 3
RETRY_DELAY = 5

def fetch_endpoint_data(base_url: str, endpoint: str) -> dict | list | None:
    """
    Realiza a requisição GET para um endpoint específico da API.
    Possui sistema de retentativa embutido para lidar com indisponibilidade temporária.
    """
    
    url = f"{base_url}/{endpoint}"

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = requests.get(url, headers=HEADERS, timeout=15)
            if response.status_code == 200:
                res_json = response.json()
                if isinstance(res_json, dict):
                    return res_json.get("value", res_json)
                return res_json
            print(
                f"Falha no endpoint '{endpoint}' (tentativa {attempt}/{MAX_RETRIES}). "
                f"Status code: {response.status_code}"
            )
        except requests.RequestException as e:
            print(
                f"Erro ao conectar ao endpoint '{endpoint}' "
                f"(tentativa {attempt}/{MAX_RETRIES}): {e}"
            )

        if attempt < MAX_RETRIES:
            time.sleep(RETRY_DELAY)

    print(f"Todas as {MAX_RETRIES} tentativas falharam para o endpoint '{endpoint}'.")
    return None

def save_data_to_json(data: dict | list, filename_prefix: str, output_dir: Path):
    """Recebe os dados e salva em um arquivo JSON na pasta de destino."""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    file_path = output_dir / f"{filename_prefix}_{timestamp}.json"

    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=4, ensure_ascii=False)

def main():
    """
    Função orquestradora: itera sobre todos os endpoints e executa o pipeline
    de extração e salvamento para cada um deles.
    """
    for endpoint in ENDPOINTS:
        data = fetch_endpoint_data(BASE_URL, endpoint)
        if data is not None:
            save_data_to_json(data, endpoint, OUTPUT_DIR)


if __name__ == "__main__":
    main()
