import os
import time
import pandas as pd
from db_connection import fetch_all_rows, list_tables

# Diretório de saída para os arquivos CSV
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Nomes das tabelas disponíveis
table_names = list_tables()
print(f"\nTabelas encontradas: {table_names}\n")

total_start = time.time()

for table_name in table_names:
    # Extração dos dados de cada tabela com paginação para contemplar todas as linhas
    table_start = time.time()
    rows = fetch_all_rows(table_name)
    table_elapsed = time.time() - table_start

    df = pd.DataFrame(rows)

    print(f"{table_name}: {len(df)} linhas, {len(df.columns)} colunas ({table_elapsed:.1f}s)")

    output_path = os.path.join(OUTPUT_DIR, f"{table_name}.csv")
    df.to_csv(output_path, index=False, encoding="utf-8")
    print(f"  → Salvo em {output_path}")

total_elapsed = time.time() - total_start
print(f"\nTempo total: {total_elapsed:.1f}s")