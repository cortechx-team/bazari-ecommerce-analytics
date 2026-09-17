import os
import logging
import pandas as pd
from db.extract.db_connection import fetch_all_rows, list_tables

# Configuração do logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

# Diretório de saída para os arquivos Parquet
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Nomes das tabelas disponíveis
table_names = list_tables()
logger.info("Tabelas encontradas: %s", table_names)

for table_name in table_names:
    # Extração dos dados de cada tabela com paginação para contemplar todas as linhas
    rows = fetch_all_rows(table_name)
    df = pd.DataFrame(rows)

    logger.info("%s: %d linhas, %d colunas", table_name, len(df), len(df.columns))

    # Salva o DataFrame como arquivo Parquet
    output_path = os.path.join(OUTPUT_DIR, f"{table_name}.parquet")
    df.to_parquet(output_path, index=False)
    logger.info("Arquivo salvo: %s", output_path)