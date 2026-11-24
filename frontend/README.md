# Dashboard Bazari (frontend)

Dashboard central da Bazari com três páginas: **Visão geral**, **Comercial** e **Logística**.
Substitui o relatório do Looker Studio (Logística 1–3 e Comercial 1–3) e segue o guia
de identidade visual (cores, Montserrat, títulos como pergunta de negócio, formatos pt-BR).

O dashboard **não consulta o BigQuery diretamente**. O workflow exporta um cubo agregado
para `public/data/dashboard.json`; as páginas leem esse arquivo com `fetch()` e aplicam os
filtros no navegador. O cubo não contém identificadores de clientes nem coordenadas.

Documentos de apoio:

- `docs/mapa-looker.md` — cada gráfico do Looker e onde ele está agora (inclusive os que
  estavam quebrados).
- `docs/animacoes-21st.md` — animações escolhidas no 21st.dev; os prompts copiados estão em
  `docs/prompts-21st/`.
- `PRODUCT.md` — contexto do produto (público, uso, compromissos de marca).

## Como rodar

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de produção em dist/
```

## Atualizar os dados

O workflow `.github/workflows/atualizar-dados.yml` consulta o projeto
`bazari-analytics` (datasets `marts` e `ml`) e roda só manualmente, pela aba **Actions**,
escolhendo a branch. Não há agendamento: a base termina em 2018, então os dados não mudam
de um dia para o outro. Para habilitar a autenticação no GitHub, configure o secret
`GCP_SA_KEY` com a chave JSON de uma service account com as permissões BigQuery Job User e
BigQuery Data Viewer. O workflow commita uma nova versão do JSON na branch escolhida quando
o conteúdo muda.

Para gerar o arquivo localmente, autentique-se com Application Default Credentials e
execute na raiz do repositório:

```bash
gcloud auth application-default login
python -m pip install google-cloud-bigquery
python scripts/exportar.py
```

O projeto e os datasets podem ser substituídos por `BQ_PROJECT_ID`, `BQ_DATASET_ID` e
`BQ_ML_DATASET_ID`; o destino padrão é `frontend/public/data/dashboard.json`. O script
grava o JSON compacto (sem espaços), o que deixa o arquivo menor. A credencial do BigQuery é usada
somente pelo script/workflow e nunca é enviada ao navegador.

## Publicar (Vercel)

O site é publicado pela linha de comando, a partir de uma conta pessoal da Vercel (o plano
gratuito não conecta repositórios privados de organizações do GitHub). Na pasta `frontend/`:

```bash
npx vercel login
npx vercel --prod
```

O `vercel.json` define o build (`npm run build`, saída `dist/`) e manda todas as rotas para
o `index.html`, para que abrir ou recarregar `/comercial` e `/logistica` funcione. Como não
há integração com o Git, um push não atualiza o site: depois de mudar o código ou o
`dashboard.json`, rode `npx vercel --prod` de novo a partir da `main`.

## Contrato do cubo

`dashboard.json` contém `generated_at`, opções de filtro e cubos agregados das sete tabelas
do BigQuery. Os cubos mantêm totais e quebras por mês, UF e categoria para que os filtros
de período, estado e categoria continuem funcionando. `customer_unique_id` e coordenadas
não são publicados. IDs de vendedores também não são incluídos: o KPI de vendedores com
atraso usa contagens agregadas por período, UF e categoria. O arquivo é público junto com o
frontend; não publique nele campos identificáveis de clientes.

A seção `models` traz os resultados agregados dos modelos de ML (dataset `ml`): valor
previsto por segmento RFM (`customer_segments_ltv`), o que mais pesa na previsão de atraso
(`delay_feature_importance`) e o desempenho do modelo por estado e categoria
(`delay_risk_by_region`). São resultados fixos e não seguem os filtros. As tabelas do `ml`
são criadas pelos notebooks em `ml/notebooks/` e, no Sandbox do BigQuery, expiram em 60
dias; se sumirem, rode os notebooks de novo antes de exportar.

## Estrutura

```text
src/
├── api/          # leitura do cubo estático, adaptadores e tipos do dashboard
├── context/      # filtros globais (sincronizados com a URL)
├── hooks/        # useApi: carregamento, erro, cancelamento e "tentar de novo"
├── components/
│   ├── layout/   # cabeçalho, logotipo, filtros e rodapé
│   ├── ui/       # cartões, KPIs, controles
│   └── charts/   # linha, barras, colunas, mapa de calor, RFM
├── lib/          # formatos pt-BR e rótulos
├── pages/        # Visão geral, Comercial, Logística
└── styles/       # tokens da identidade visual e estilos globais
```

## Identidade visual

Os tokens estão em `src/styles/tokens.css` (e em hex em `src/components/charts/theme.ts`).
Regras aplicadas:

- Coral só para atraso e pontos de atenção; receita em verde-petróleo; ticket médio em petróleo claro.
- Barras horizontais ordenadas para comparar categorias; linha para séries no tempo; eixos a partir de zero.
- Cada gráfico tem um destaque que responde à pergunta do título.
- Onde o vendedor aparece como referência logística, a nota sobre transportadora é exibida.

O logotipo é o mesmo do relatório do Looker: `public/bazari-logo.png` (símbolo + nome) e
`public/bazari-mark.png` (só o símbolo, usado na barra recolhida e como favicon). O fundo
off-white da imagem original foi removido; o desenho não foi alterado.
