# Padrões de Desenvolvimento & Contribuição (Squad Analytics)

Este guia estabelece a estrutura de pastas, fluxo de branches e o template oficial para Pull Requests no repositório `bazari-ecommerce-analytics`.

---

## 📁 Estrutura do Repositório

```text
bazari-ecommerce-analytics/
├── .github/
│   └── PULL_REQUEST_TEMPLATE.md
├── Ingestion/                 # Scripts de extração/ingestão de dados da API
│   └── json_server_api/       # Extração da API bazari-server (json-server)
├── dbt_project/              # Projeto dbt Core (Staging -> Intermediate -> Marts)
│   ├── models/
├── ml/                       # Pipelines, scripts e modelos de Machine Learning
├── dashboards/               # Documentação, exports ou assets de BI (Power BI / Metabase)
├── docs/                     # Documentação de arquitetura, dicionário de dados e decisões
├── .gitignore
└── README.md
```

---

## 🌿 Convenção de Branches

Para manter a organização entre as squads e facilidade nos Code Reviews, siga o padrão de nomeação para branches:

- **Staging / dbt:** `feat/dbt-stg-<nome_tabela>`
- **Intermediate / dbt:**  `feat/dbt-int-<nome_modelo>`
- **Marts / dbt:** `feat/dbt-mart-<nome_mart>`
- **ML:** `feat/ml-<problema_de_negocio>` (ex: `feat/ml-previsao-atraso`, `feat/ml-segmentacao-rfm`)
- **Dashboards:** `feat/dash-<area_negocio>` (ex: `feat/dash-logistica`)
- **Fix / Ajustes:** `fix/<descricao-curta>`

---

## 📋 Checklist de Pull Request (PR)

Ao abrir um PR, utilize o template automático em `.github/PULL_REQUEST_TEMPLATE.md` e certifique-se de preencher todas as seções.
