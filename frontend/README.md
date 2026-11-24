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
`bazari-analytics`, dataset `marts`, todos os dias às 09:00 UTC e também pode ser
executado manualmente pela aba **Actions**. Para habilitar a autenticação no GitHub,
configure o secret `GCP_SA_KEY` com a chave JSON de uma service account com as permissões
BigQuery Job User e BigQuery Data Viewer. O workflow publica uma nova versão do JSON no
repositório quando o conteúdo muda. O agendamento automático do GitHub só roda na branch
padrão; enquanto a feature estiver em `feat/dashboard`, use a execução manual selecionando
essa branch ou aguarde o merge para ativar o cron.

Para gerar o arquivo localmente, autentique-se com Application Default Credentials e
execute na raiz do repositório:

```bash
gcloud auth application-default login
python -m pip install google-cloud-bigquery
python scripts/exportar.py
```

O projeto e o dataset podem ser substituídos por `BQ_PROJECT_ID` e `BQ_DATASET_ID`; o
destino padrão é `frontend/public/data/dashboard.json`. A credencial do BigQuery é usada
somente pelo script/workflow e nunca é enviada ao navegador.

## Contrato do cubo

`dashboard.json` contém `generated_at`, opções de filtro e cubos agregados das sete tabelas
do BigQuery. Os cubos mantêm totais e quebras por mês, UF e categoria para que os filtros
de período, estado e categoria continuem funcionando. `customer_unique_id` e coordenadas
não são publicados. IDs de vendedores também não são incluídos: o KPI de vendedores com
atraso usa contagens agregadas por período, UF e categoria. O arquivo é público junto com o
frontend; não publique nele campos identificáveis de clientes.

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
