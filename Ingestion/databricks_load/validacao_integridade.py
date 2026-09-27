import requests
from pyspark.sql.functions import col

import time

# puxar dados da fonte original (API) para o teste
def obter_dados_api(url):
    for attempt in range(1, 4):
        try:
            response = requests.get(url, headers={"Accept": "application/json"}, timeout=30)
            if response.status_code == 200:
                res_json = response.json()
                if isinstance(res_json, dict):
                    return res_json.get("value", res_json)
                return res_json
        except Exception as e:
            print(f"tentativa {attempt}/3 falhou para {url}: {e}")
            time.sleep(5)
    return []

dados_fonte_products = obter_dados_api('https://bazari-server.onrender.com/products')
dados_fonte_sellers = obter_dados_api('https://bazari-server.onrender.com/sellers')
dados_fonte_category = obter_dados_api('https://bazari-server.onrender.com/category_translation')

# função que valida os critérios de aceitação do cartão
def validar_integridade(nome_tabela, nome_pk, dados_fonte_api):
    print(f"\n{'='*50}")
    print(f"validando tabela cortechx_dw.raw.{nome_tabela}")
    print(f"{'='*50}")
    
    #conecta à tabela que está no Databricks
    df_banco = spark.table(f"cortechx_dw.raw.{nome_tabela}")
    
    #critério 1: contagem de Linhas
    qtd_fonte = len(dados_fonte_api)
    qtd_banco = df_banco.count()
    
    if qtd_fonte == qtd_banco:
        print(f"contagem: ok (Fonte: {qtd_fonte} linhas | databricks: {qtd_banco} linhas)")
    else:
        print(f"contagem: erro Perda ou duplicação. (Fonte: {qtd_fonte} | db: {qtd_banco})")

    #critério 2: verificação de chaves primárias (sem duplicação)
    qtd_pk_distinta = df_banco.select(nome_pk).distinct().count()
    duplicados = qtd_banco - qtd_pk_distinta
    
    if duplicados == 0:
        print(f"duplicados (PK '{nome_pk}'): ok Nenhuma duplicação.")
    else:
        print(f"duplicados (PK '{nome_pk}'): erro {duplicados} registos duplicados.")

    #critério 3: erros de carga (campos nulos na pk)
    nulos = df_banco.filter(col(nome_pk).isNull()).count()
    if nulos == 0:
        print(f"NULOS NA PK: OK! Nenhum valor nulo.")
    else:
        print(f"NULOS NA PK: ERRO! {nulos} registos com chave nula.")

#correr a validação para as 3 tabelas
validar_integridade("products", "product_id", dados_fonte_products)
validar_integridade("sellers", "seller_id", dados_fonte_sellers)
validar_integridade("category_translation", "product_category_name", dados_fonte_category)
