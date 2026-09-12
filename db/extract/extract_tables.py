import os
import pandas as pd
from db_connection import fetch_all_rows, list_tables

# Diretório de saída para os arquivos CSV
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Nomes das tabelas disponíveis
table_names = list_tables()
print(f"\nTabelas encontradas: {table_names}\n")

for table_name in table_names:
    # Extração dos dados de cada tabela com paginação para contemplar todas as linhas
    rows = fetch_all_rows(table_name)
    df = pd.DataFrame(rows)

    print(f"{table_name}: {len(df)} linhas, {len(df.columns)} colunas")