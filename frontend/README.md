# Dashboard Bazari (frontend)

Dashboard central da Bazari com três páginas: **Visão geral**, **Comercial** e **Logística**.
Substitui o relatório do Looker Studio (Logística 1–3 e Comercial 1–3) e segue o guia
de identidade visual (cores, Montserrat, títulos como pergunta de negócio, formatos pt-BR).

O dashboard **não consulta o BigQuery diretamente**: consome uma API publicada no Render,
que expõe os marts (`cortechx_dw`) já agregados. Enquanto a chave da API não está
disponível, as telas usam dados de exemplo (`src/mocks/data.ts`), sinalizados na barra
lateral e no rodapé com "Dados de exemplo". Os dados de exemplo reagem aos filtros só para
que as transições possam ser testadas; não são reais.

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

## Ligando a API do Render

1. Copie `.env.example` para `.env.local`.
2. Preencha `VITE_API_BASE_URL` e `VITE_API_KEY`.
3. Troque `VITE_USE_MOCK=false`.

Nenhuma tela precisa mudar: cada página chama um endpoint (`src/api/endpoints.ts`) e a
resposta precisa seguir os tipos de `src/api/types.ts`.

> **Atenção à chave:** variáveis `VITE_*` vão para o JavaScript do navegador, então
> qualquer pessoa com acesso ao dashboard consegue ler a chave. Use na API uma chave
> **somente leitura**, restrinja o CORS ao domínio do dashboard e nunca reutilize a
> credencial do BigQuery aqui.

## Contrato da API

Todas as rotas são `GET`, recebem o header `X-API-Key` e respondem JSON.

| Rota          | Resposta (tipo em `types.ts`) | Usada em                 |
|---------------|-------------------------------|--------------------------|
| `/meta`       | `Meta`                        | Rodapé (última atualização) |
| `/filters`    | `FilterOptions`               | Opções de estado e categoria |
| `/overview`   | `OverviewData`                | Visão geral              |
| `/commercial` | `CommercialData`              | Comercial                |
| `/logistics`  | `LogisticsData`               | Logística                |

Filtros globais vão como query string (todos opcionais):

| Parâmetro  | Valores                                   |
|------------|-------------------------------------------|
| `period`   | `2016`, `2017`, `2018`, `last-12m` (ausente = todo o período) |
| `state`    | UF do cliente, ex.: `SP`                  |
| `category` | `category_name` da `dim_bazari__products`, ex.: `bed_bath_table` |

Convenções da resposta:

- Taxas como **fração** (`0.0787` = 7,87%); o frontend formata.
- Valores em reais sem arredondar; meses como `"YYYY-MM"`.
- Categorias com a chave crua em inglês; o frontend traduz em `src/lib/labels.ts`.
- `revenueByCategory` e `flowByState` podem trazer uma linha `"others"` com o restante.
- `previous`: as mesmas métricas dos KPIs no período anterior de mesmo tamanho (2018 → 2017,
  últimos 12 meses → 12 meses anteriores); `null` quando não há base (todo o período, 2016).
  É o que alimenta a variação mostrada nos KPIs.
- `byCategory` (Logística): uma linha por categoria com pedidos, taxa de atraso, dias de
  atraso e frete médio; alimenta os rankings e a tabela de detalhe.

### De onde vem cada métrica (sugestão para a API)

| Métrica | Mart | Regra |
|---|---|---|
| Receita, pedidos, ticket médio, pagamentos, parcelas | `fct_bazari__orders` | exclui `canceled` e `unavailable`; pedidos com `count(distinct order_id)` |
| Clientes, recompra, segmentos RFM | `fct_bazari__customer_value`, `agg_bazari__customer_product_repurchase` | cliente = `customer_unique_id` |
| Taxa de atraso, dias de atraso, distância, frete | `fct_bazari__deliveries` | `is_delayed`, `delivery_delay_days`, `distance_km_amount` |
| Vendedores | `dim_bazari__sellers` | — |

## Estrutura

```text
src/
├── api/          # cliente HTTP, endpoints e tipos (contrato da API)
├── mocks/        # dados de exemplo usados enquanto a API não está ligada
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
