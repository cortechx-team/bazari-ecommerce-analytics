## Descrição

Explique em 1-3 frases o que este PR faz e por quê. Evite só listar arquivos alterados — foque no objetivo de negócio ou técnico.

## Contexto / Task relacionada

- Task: #<número ou link>
- Etapa do projeto: 
- [ ] Ingestão 
- [ ] Staging 
- [ ] Intermediate 
- [ ] Marts 
- [ ] Dashboard 
- [ ] ML 
- [ ] Orquestração 
- [ ] Outro

## O que mudou

- Liste as principais mudanças (bullets curtos)
- **Se for modelo dbt:** cite o nome do model e a camada (`staging` / `intermediate` / `marts`)
- **Se for código de ML:** cite o problema de negócio e a métrica/abordagem utilizada (ex: classificação de atrasos, regressão de LTV, agrupamento RFM)
- **Se for Dashboard/BI:** descreva os indicadores, filtros e relatórios adicionados ou alterados

## Como testar / validar

Descreva os passos para quem for revisar conseguir rodar e validar localmente (comandos, ordem de execução, dados de exemplo).

```bash
# exemplo dbt
dbt run --select stg_orders
dbt test --select stg_orders

# exemplo ML
python ml/src/train.py --config configs/atraso_delivery.yaml
```

## Checklist do autor
> Antes de pedir revisão

- [ ] O código roda localmente sem erro
- [ ] Nomeação segue o padrão do squad (tabelas, colunas, variáveis e branches)
- [ ] **Se modelo dbt:** possui testes obrigatórios (`not_null`, `unique` e `relationships` nas PKs/FKs onde fizer sentido)
- [ ] **Se modelo dbt:** possui documentação completa no `.yml` (descrição da tabela e de todas as colunas)
- [ ] **Se código Python/ML:** livre de credenciais, chaves de API, senhas ou dados sensíveis hardcoded
- [ ] Sem arquivos temporários ou lixo no commit (`.ipynb_checkpoints`, `__pycache__`, logs, exportações acidentais de `.csv`/`.parquet`)
- [ ] Branch sincronizada e atualizada com a branch principal (`main`/`dev`) sem conflitos
- [ ] Título do PR é claro, objetivo e segue o padrão (ex: `feat(dbt): adiciona stg_orders e testes`)

## Checklist do revisor 1
> Bárbara/Thaís/Pedro

- [ ] Entendi o objetivo técnico e de negócio do PR apenas lendo a descrição
- [ ] Os passos de teste/validação informados funcionam e cobrem o escopo proposto
- [ ] Código legível, bem estruturado e alinhado com as boas práticas do projeto
- [ ] Não introduz duplicação de lógica ou retrabalho em relação a models/scripts existentes
- [ ] Decisão:
  - [ ] Aprovado
  - [ ] Aprovado com sugestões (não impeditivas)
  - [ ] Mudanças solicitadas

## Checklist do revisor 2 (opcional)
> Bárbara/Thaís/Pedro

- [ ] Entendi o objetivo técnico e de negócio do PR apenas lendo a descrição
- [ ] Os passos de teste/validação informados funcionam e cobrem o escopo proposto
- [ ] Código legível, bem estruturado e alinhado com as boas práticas do projeto
- [ ] Não introduz duplicação de lógica ou retrabalho em relação a models/scripts existentes
- [ ] Decisão:
  - [ ] Aprovado
  - [ ] Aprovado com sugestões (não impeditivas)
  - [ ] Mudanças solicitadas