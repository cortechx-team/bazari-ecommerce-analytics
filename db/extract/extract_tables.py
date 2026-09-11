import os
import pandas as pd
from db_connection import supabase, list_tables

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(OUTPUT_DIR, exist_ok=True)

table_names = list_tables()
print(f"Tabelas encontradas: {table_names}\n")

for table_name in table_names:
    result = supabase.table(table_name).select("*").execute()
    df = pd.DataFrame(result.data)
    filepath = os.path.join(OUTPUT_DIR, f"{table_name}.csv")
    df.to_csv(filepath, index=False)
    print(f"{table_name}: {len(df)} linhas → {filepath}")

print("\nExtração concluída.")