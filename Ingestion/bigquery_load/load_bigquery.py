"""
Carga da camada Raw no BigQuery
Objetivo: extrair as tabelas do Supabase e da API Bazari e gravá-las no
dataset raw do BigQuery, substituindo o conteúdo anterior (WRITE_TRUNCATE).

A gravação usa load job, que é gratuito e funciona no BigQuery Sandbox
(o Sandbox não aceita INSERT/UPDATE/MERGE).

Como executar (a partir da raiz do repositório):
    python -m Ingestion.bigquery_load.load_bigquery
"""

import os
import sys
import time
import logging
import pandas as pd
from google.cloud import bigquery
from db.extract.db_connection import fetch_all_rows, list_tables
from Ingestion.json_server_api.extract import BASE_URL, ENDPOINTS, fetch_endpoint_data

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger(__name__)

GCP_PROJECT_ID = os.getenv("GCP_PROJECT_ID")
GCP_LOCATION = os.getenv("GCP_LOCATION", "US")
RAW_DATASET = "raw"

if not GCP_PROJECT_ID:
    raise ValueError("A variável de ambiente 'GCP_PROJECT_ID' não está definida. Verifique o arquivo .env.")


def load_table(client: bigquery.Client, table_name: str, df: pd.DataFrame) -> None:
    """Grava o DataFrame em raw.<table_name> e confere se nenhuma linha se perdeu."""
    table_id = f"{GCP_PROJECT_ID}.{RAW_DATASET}.{table_name}"
    job_config = bigquery.LoadJobConfig(write_disposition="WRITE_TRUNCATE")

    job = client.load_table_from_dataframe(df, table_id, job_config=job_config)
    job.result()

    # Volumetria: o total gravado tem que ser igual ao total extraído da fonte
    if job.output_rows != len(df):
        raise RuntimeError(
            f"{table_id}: {len(df)} linhas extraídas, mas {job.output_rows} gravadas."
        )

    # O Sandbox tem cota vitalícia de 10 GiB, então o tamanho fica registrado no log
    table = client.get_table(table_id)
    logger.info("%s: %d linhas gravadas (%.1f MB)", table_id, table.num_rows, table.num_bytes / 1024**2)


def main():
    client = bigquery.Client(project=GCP_PROJECT_ID, location=GCP_LOCATION)
    client.create_dataset(f"{GCP_PROJECT_ID}.{RAW_DATASET}", exists_ok=True)

    start_total = time.perf_counter()
    errors = []

    # Tabelas do Supabase. As que também vêm da API são puladas aqui, porque a
    # versão da API é a que fica no raw (gravar as duas gastaria cota à toa).
    supabase_tables = [t for t in list_tables() if t not in ENDPOINTS]
    logger.info("Tabelas do Supabase a carregar: %s", supabase_tables)

    for table_name in supabase_tables:
        try:
            load_table(client, table_name, pd.DataFrame(fetch_all_rows(table_name)))
        except Exception as e:
            logger.error("Erro na tabela %s: %s", table_name, e)
            errors.append(table_name)

    # Tabelas da API Bazari
    for endpoint in ENDPOINTS:
        data = fetch_endpoint_data(BASE_URL, endpoint)
        if data is None:
            errors.append(endpoint)
            continue
        try:
            load_table(client, endpoint, pd.DataFrame(data))
        except Exception as e:
            logger.error("Erro na tabela %s: %s", endpoint, e)
            errors.append(endpoint)

    logger.info("Tempo total de execução: %.2f segundos", time.perf_counter() - start_total)

    # Termina com erro se alguma tabela não foi carregada
    if errors:
        logger.error("Tabelas com erro: %s", errors)
        sys.exit(1)


if __name__ == "__main__":
    main()
