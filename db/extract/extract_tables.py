import os
import logging
import pandas as pd
from db.extract.db_connection import fetch_all_rows, list_tables
from concurrent.futures import ThreadPoolExecutor, as_completed
import time

# Configuração do logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

# Diretório de saída para os arquivos Parquet
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(OUTPUT_DIR, exist_ok=True)

def process_tables(table_title):
    start_table = time.perf_counter()

    try:
        rows = fetch_all_rows(table_title)
        df = pd.DataFrame(rows)

        output_path = os.path.join(OUTPUT_DIR, f"{table_title}.parquet")
        df.to_parquet(output_path, index=False)

        duration_table = time.perf_counter() - start_table

        return table_title, len(df), len(df.columns), duration_table, None

    except Exception as e:
        # Aviso no funcionamento dessa thread ao tentar extrair a tabela
        duration_table = time.perf_counter() - start_table

        return table_title, 0, 0, duration_table, str(e)

def main():
    # Nomes das tabelas disponíveis
    table_names = list_tables()
    logger.info("Tabelas encontradas: %s", table_names)

    start_total = time.perf_counter()

    with ThreadPoolExecutor(max_workers=4) as executor:
        # dicionário com todas as tabelas a serem processadas
        futures = {executor.submit(process_tables, table): table for table in table_names}

        for future in as_completed(futures):
            # Threads finalizadas (a_completed) tem seus ressultados exibidos
            title, num_rows, num_cols, duration, error = future.result()
            if error:
                logger.info("[%.2f] Erro na requisição da tabela %s: %s", duration, title, error)
            else:
                logger.info("[%.2f] %s: %d linhas, %d colunas", duration, title, num_rows, num_cols)

    total_elapsed = time.perf_counter() - start_total
    logger.info("\nTempo total de execução: %.2f segundos", total_elapsed)

if __name__ == "__main__":
    main()