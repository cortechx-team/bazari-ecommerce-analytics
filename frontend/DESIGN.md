---
name: Dashboard Bazari
description: Painel de perguntas de negócio respondidas para os times de comercial e logística da Bazari.
colors:
  petrol: "#204D52"
  coral: "#E9734F"
  ink: "#1E1D1B"
  page: "#F4F3EF"
  card: "#FFFFFF"
  line: "#DAD7CF"
  ink-2: "#5F5E5A"
  neutral: "#9A978E"
  ticket: "#5B8E94"
  cat-1: "#204D52"
  cat-2: "#E9734F"
  cat-3: "#5B8E94"
  cat-4: "#E3A93B"
  cat-5: "#7A5C8E"
  cat-6: "#8A9BA3"
  seq-1: "#E3EEEE"
  seq-2: "#B5D1D3"
  seq-3: "#7FAFB3"
  seq-4: "#4C8087"
  seq-5: "#204D52"
  alert-soft: "#FBE3DA"
typography:
  headline:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  kpi:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  section:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "16px"
    fontWeight: 600
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.35
  body:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  label:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 500
  axis:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 400
  note:
    fontFamily: "Montserrat, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "10px"
    fontWeight: 400
rounded:
  cell: "4px"
  thumb: "5px"
  tip: "6px"
  md: "8px"
spacing:
  gap: "16px"
  gutter: "28px"
  gutter-narrow: "16px"
  panel-x: "20px"
  maxw: "1480px"
  sidebar-open: "240px"
  sidebar-closed: "68px"
components:
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
  kpi-strip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
  sidebar:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink-2}"
    width: "{spacing.sidebar-open}"
    padding: "20px 12px 16px"
  sidebar-item:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.md}"
    height: "42px"
    padding: "0 12px"
  sidebar-item-active:
    backgroundColor: "{colors.petrol}"
    textColor: "{colors.card}"
    rounded: "{rounded.md}"
  segmented:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.md}"
    padding: "3px"
  segmented-option-active:
    backgroundColor: "{colors.petrol}"
    textColor: "{colors.card}"
    rounded: "{rounded.thumb}"
    height: "28px"
  segmented-quiet-option-active:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.thumb}"
  select:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "0 34px 0 12px"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card}"
    rounded: "{rounded.tip}"
    padding: "8px 10px"
  segment-alert:
    backgroundColor: "{colors.alert-soft}"
    textColor: "{colors.ink}"
    padding: "12px 14px"
---

# Design System: Dashboard Bazari

<!-- Fonte da verdade das cores e da fonte: guia "Identidade visual do dashboard Bazari" (vinculante). Os valores acima são cópia do guia, espelhados em src/styles/tokens.css e src/components/charts/theme.ts. Não criar cores ou fontes novas sem alinhar com a liderança. -->

## Overview

**Creative North Star: "O painel de perguntas respondidas"**

Cada cartão do dashboard é uma pergunta de negócio herdada do Looker e termina na resposta. A resposta é marcada pelo hexágono do logotipo, na mesma cor que a marca destacada no gráfico: quem lê o título, olha o gráfico e desce à linha de resposta encontra a mesma cor três vezes. O sistema recusa a grade de cartões iguais com número grande e faixa colorida; o destaque está na resposta, não na moldura.

O chão é off-white, os painéis são brancos com borda fina e raio de 8px, sem sombra. A densidade é de ferramenta de trabalho: o painel é projetado em reunião e lido no notebook, então números e títulos precisam funcionar a distância (KPI em 32px, números tabulares em toda a interface). Uma única fonte, Montserrat, carrega toda a hierarquia apenas por tamanho e peso. Só tema claro.

O movimento é curto e funcional: a pílula ativa desliza entre os itens da barra lateral e dos controles segmentados, os KPIs rolam os dígitos ao trocar um filtro, e a página entra com um fade curto. Nada anima sem uma mudança de estado que o justifique, e tudo cai para instantâneo com `prefers-reduced-motion`.

**Key Characteristics:**
- Título de gráfico como pergunta de negócio, em caixa de frase; a resposta fecha o cartão com o hexágono.
- Cores com significado fixo em todas as páginas: petróleo é volume e normal, coral é sempre atraso ou atenção.
- Superfícies planas (branco sobre off-white, borda #DAD7CF), sem sombras de cartão.
- Montserrat única, números tabulares, formatos pt-BR.
- Shell de produto: barra lateral recolhível, cabeçalho de página fixo com filtros, grade de 12 colunas.

## Colors

Paleta institucional sóbria: um verde-petróleo profundo que carrega quase tudo, um coral reservado para o alerta e neutros quentes de papel.

### Primary
- **Verde-petróleo Bazari** (petrol): receita, volume, pedidos, o estado "normal" e toda seleção da interface (pílula ativa da barra lateral, opção ativa do controle segmentado, foco, filtro ativo, hexágono do título da página). Texto sobre petróleo é sempre branco.

### Secondary
- **Coral de atenção** (coral): exclusivamente atraso, alerta e ponto de atenção (taxa de atraso, vendedores acima da média, segmento RFM "em risco"). Texto sobre coral é sempre quase preto (ink). Sobre branco, o coral não tem contraste para texto pequeno: na variação de KPI que piorou, o número fica em tinta e só a seta é coral.

### Tertiary
- **Petróleo claro do ticket** (ticket): ticket médio, em qualquer página.
- **Paleta categórica** (cat-1 a cat-6): petróleo, coral, petróleo claro, mostarda, ameixa, cinza azulado, sempre nesta ordem e no máximo 6 séries.
- **Escala sequencial** (seq-1 a seq-5): do petróleo muito claro ao petróleo, menor para maior; usada no mapa de calor.
- **Escala de atraso** (alert-soft → coral): intensidade de atraso; o atraso nunca parece "bom".

### Neutral
- **Quase preto** (ink): texto principal, rótulos de categoria nos eixos, fundo do tooltip, contorno do pico no mapa de calor.
- **Off-white** (page): chão da página, trilho das barras em célula, cursor dos gráficos.
- **Branco de cartão** (card): painéis, faixa de KPIs, barra lateral, controles.
- **Linha** (line): bordas de 1px, divisórias, grade dos gráficos (0,6px), eixo X.
- **Texto secundário** (ink-2): subtítulos, legendas, valores nos eixos, rótulos de KPI, rodapé.
- **Neutro** (neutral): "outros" e barras sem destaque; ponto de status em dados de exemplo; hover de borda dos controles.

### Named Rules
**The Coral Is Alarm Rule.** Coral significa sempre atraso ou atenção, nunca receita. Um gráfico de receita destaca a resposta com petróleo (ou petróleo claro, no ticket), nunca com coral.

**The Same Thing, Same Color Rule.** Receita é petróleo, atraso é coral, ticket é petróleo claro, "outros" é neutro, em todas as páginas e em todos os componentes. O hexágono da resposta usa a cor do destaque do gráfico (`answerTone`: petrol, coral ou ticket).

**The No New Colors Rule.** Estados derivados (hover, seleção de texto, fundo do segmento em alerta) são misturas `color-mix` da própria paleta; nenhum hex fora do guia.

## Typography

**Display Font:** Montserrat (com system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Montserrat
**Label/Mono Font:** Montserrat (o guia não prevê fonte mono)

**Character:** Uma geométrica única, segura e legível a distância, cuja hierarquia vem só do tamanho e do peso; números tabulares em todo o corpo para que colunas e KPIs alinhem.

### Hierarchy
- **Headline / título da página** (600, 24px, 1.2, -0.015em): o nome da página no cabeçalho, precedido do hexágono de 14px. Cai para 20px abaixo de 480px.
- **KPI** (600, 32px, 1.15, -0.02em): o valor de cada KPI da faixa, animado por NumberFlow. 24px abaixo de 860px, 21px abaixo de 480px.
- **Section** (600, 16px, -0.01em): cabeçalho de seção que agrupa painéis na grade.
- **Title / título do gráfico** (500, 14px, 1.35): a pergunta de negócio no topo do painel.
- **Body** (400, 14px base; 13px na linha de resposta, na frase de contexto, na tabela e nos selects): texto corrido e células.
- **Label** (500, 12px): rótulo do KPI, opções do controle segmentado, cabeçalhos de tabela, subtítulo do painel.
- **Axis** (400, 11px): ticks dos eixos, legendas, valores na ponta das barras, meta do KPI.
- **Note** (400, 10px): nota de rodapé do painel e rodapé da página (fonte e data).

### Named Rules
**The Business Question Rule.** Todo título de gráfico é uma pergunta de negócio em caixa de frase ("Em quais meses vendemos mais?"). Nunca título em caixa alta, nunca nome de métrica solto.

**The Tabular Numbers Rule.** `font-variant-numeric: tabular-nums` no corpo inteiro; números sempre em formato pt-BR.

## Layout

Shell de produto em três faixas: barra lateral à esquerda, cabeçalho de página fixo e conteúdo em grade.

- **Barra lateral:** fixa na altura da janela, 240px aberta e 68px recolhida (só ícones e o símbolo do logo). O estado fica salvo no navegador; abaixo de 860px começa recolhida.
- **Cabeçalho de página:** fixo no topo ao rolar, fundo off-white translúcido (94%) com desfoque de 8px. Quando gruda, compacta: padding de 28/16px cai para 12/12px, a frase de contexto some e aparece a borda inferior. Título e frase à esquerda, filtros globais (período, estado, categoria, limpar) na mesma faixa à direita, quebrando para baixo quando falta espaço. Abaixo de 860px deixa de ser fixo.
- **Conteúdo:** container de no máximo 1480px com gutter de 28px (16px abaixo de 860px). Grade de 12 colunas com gap de 16px; painéis em spans de 4, 5, 6, 7, 8 ou 12.
- **Ordem:** faixa de KPIs em 12 colunas, depois gráfico de tempo (7–8 colunas) ao lado do ranking (4–5), descendo do panorama ao detalhe até a tabela.
- **Responsivo:** até 1280px, spans 4/5 viram 6 e 7/8 viram 12; até 1100px, 5 KPIs se arranjam em 3 + 2; até 860px, tudo em coluna única e KPIs em duas colunas.

## Elevation & Depth

Sistema plano. A profundidade vem do contraste tonal entre o chão off-white e os painéis brancos, com borda de 1px na cor de linha. Cartões, faixa de KPIs e controles não têm sombra. A única sombra é a do tooltip, que flutua sobre o gráfico; o cabeçalho fixo se separa do conteúdo por translucidez e borda, não por sombra.

### Shadow Vocabulary
- **Tooltip** (`box-shadow: 0 6px 18px rgb(30 29 27 / 0.18)`): só no tooltip escuro dos gráficos.
- **Anel interno** (`box-shadow: inset 0 0 0 1px var(--line)` ou `var(--petrol)`): não é elevação; desenha a seleção neutra do segmentado e o filtro ativo.

### Named Rules
**The Flat Panel Rule.** Painéis são planos: branco, borda #DAD7CF de 1px, raio de 8px. Sem sombra, sem faixa colorida no topo ou na lateral.

## Shapes

Cantos suavemente arredondados e consistentes: 8px para painéis, faixa de KPIs, itens e pílula da barra lateral, selects e botões; 5px para a opção interna do segmentado; 6px para o tooltip; 4px para células do mapa de calor e ponta das barras (só no lado do valor); 2px para os quadrados da legenda. O hexágono do logotipo é a única forma não retangular do sistema e é usada como marcador, sem exagero: no título da página (14px), na linha de resposta (11px) e no segmento em alerta (10px).

## Components

### Navegação: barra lateral
Adaptada do componente Sidebar da Wensity (21st.dev). Fundo branco, borda direita de 1px.
- **Itens:** 42px de altura, ícone Lucide de 18px (traço 1,8) e rótulo 14px/500 em ink-2; hover escurece o texto e aplica o fundo `--hover`.
- **Ativo:** pílula petróleo atrás do item, texto branco. A pílula é um elemento único que desliza até o item por `transform` (300ms, `cubic-bezier(0.23, 1, 0.32, 1)`), animada pelo compositor; ela se move no clique, antes de a página nova terminar de renderizar.
- **Recolher:** largura anima por transição CSS de 240ms em `cubic-bezier(0.23, 1, 0.32, 1)` (interrompível); rótulos entram e saem com fade de 120ms. O logo completo troca pelo símbolo.
- **Rodapé:** status dos dados (ponto petróleo para API, neutro para dados de exemplo) e botão recolher.

### Cabeçalho de página e filtros
Título com hexágono, frase de contexto, filtros na mesma faixa. Selects de 36px com seta desenhada em ink-2; filtro ativo ganha borda e anel petróleo. "Limpar (n)" é um botão de texto petróleo.

### Controle segmentado (Segmented)
Trilho branco com borda, padding de 3px, opções de 28px em label 12px/500.
- **brand:** opção ativa com marcador petróleo e texto branco (período global).
- **quiet:** opção ativa em off-white com anel de linha e texto ink (troca de métrica dentro de um gráfico).
- O marcador desliza por `transform` e `width` (280ms, mesma curva da barra lateral) e se move no clique; as posições dos botões são medidas só na montagem e no redimensionamento.

### Faixa de KPIs (Kpi strip)
Um único painel branco dividido em 5 células por divisórias verticais, não cinco cartões. Cada célula: rótulo 12px, valor 32px animado por NumberFlow (dígitos rolam do valor anterior ao novo, já em pt-BR) e meta com a variação contra o período anterior. Variação melhor em petróleo; pior em tinta com seta coral; estável em ink-2. Carregando, um skeleton em linha.

### Painel (Panel)
O contêiner de toda pergunta: título-pergunta 14px/500, subtítulo opcional, ações à direita (normalmente um segmentado quiet), corpo com altura mínima, linha de resposta, nota de rodapé. Estados: skeleton com brilho off-white, erro com "Tentar de novo", vazio que aponta para os filtros, e atualização com o corpo a 55% de opacidade.

### Linha de resposta (assinatura)
Fecha o painel sob uma divisória de 1px: hexágono de 11px na cor do destaque do gráfico, texto 13px em ink-2 com o dado-resposta em negrito ink. Só aparece quando há dados. É o movimento de assinatura do sistema e liga a pergunta à marca destacada no gráfico.

### Gráficos
Gráficos desenhados à mão, sem biblioteca: linha e colunas em SVG, barras horizontais em HTML/CSS. Nenhum gráfico mede o DOM ao renderizar. Eixos em Axis 11px ink-2, grade horizontal de 0,6px na cor de linha, sem grade vertical, eixos a partir de zero. Animações sem custo de layout: barras recortadas por `clip-path`, rótulos e linhas de média por `transform`, colunas por `scaleY`, a linha desenha na entrada e transiciona o `d` (300 a 350ms). Tooltip escuro (ink, texto branco, raio 6px).
- **BarList:** barras horizontais ordenadas, até 20px de espessura, valor na ponta (com fundo branco para cruzar a linha de referência), sem eixo X. Tons: base (petróleo), highlight (coral para atraso, petróleo quando é receita), muted (neutro). Linha de referência tracejada em ink com rótulo 10px.
- **PairedBars:** duas medidas por categoria, barras de 14px; "Outros" fica neutro e por último.
- **TrendChart:** linha de 2px sem pontos, cursor tracejado; o ponto máximo é marcado com rótulo 11px/600 na cor do destaque.
- **ColumnChart:** colunas de até 40px com topo arredondado, destaque opcional por coluna.
- **Heatmap:** grade de células de 30px, raio 4px, escala sequencial de petróleo; o pico de cada linha leva contorno interno de 2px em ink.
- **RfmSegments:** faixa de segmentos lado a lado com divisórias (nome 12px/500, valor 22px/600, notas 11px); o segmento "em risco" ganha fundo coral claro e hexágono coral.

### Tabela de detalhe (DataTable)
Cabeçalhos 12px/500 ink-2 ordenáveis (aria-sort, ícone de seta), células 13px com divisória de linha a 55%, colunas numéricas à direita, barra em célula (trilho off-white de 88×6px), "Ver todas as n linhas" quando limitada.

### Movimento
- Transição de página: entrada com fade e 6px de subida em 200ms (`cubic-bezier(0.16, 1, 0.3, 1)`), saída de 120ms.
- Microestados (cor, fundo, borda): 150ms em `--ease-out`.
- Compactação do cabeçalho: padding em 200ms.
- Movimento reduzido: `MotionConfig reducedMotion="user"`, rótulos sem fade e todas as transições e animações CSS (pílula, marcador, barras, linha) a 0,01ms.

## Do's and Don'ts

### Do:
- **Do** escrever cada título de gráfico como pergunta de negócio em caixa de frase e fechar o painel com a linha de resposta e o hexágono na cor do destaque.
- **Do** usar petróleo (#204D52) para receita, volume e seleção; coral (#E9734F) só para atraso e atenção; petróleo claro (#5B8E94) para ticket médio; neutro (#9A978E) para "outros".
- **Do** usar a paleta categórica na ordem fixa e no máximo 6 séries; escala sequencial de petróleo para intensidade, escala coral clara → coral para atraso.
- **Do** manter painéis planos: branco, borda #DAD7CF de 1px, raio de 8px, sobre o chão #F4F3EF.
- **Do** usar só Montserrat, com os tamanhos do guia (24 / 14 / 32 / 11–12 / 10) e números tabulares em pt-BR.
- **Do** colocar texto branco sobre petróleo e texto quase preto sobre coral.
- **Do** dar a toda animação um caminho de movimento reduzido.

### Don't:
- **Don't** usar coral para receita ou para qualquer resposta positiva.
- **Don't** criar cores ou fontes novas sem alinhar com a liderança; estados derivam da paleta com `color-mix`.
- **Don't** montar grades de cartões iguais com número grande e faixa colorida; os KPIs vivem numa faixa única com divisórias.
- **Don't** colocar sombra em painéis; a única sombra é a do tooltip.
- **Don't** identificar séries só pela cor, nem combinar vermelho e verde; sempre com rótulo ou legenda.
- **Don't** usar texto coral pequeno sobre branco; no texto, a tinta carrega o número e o coral fica na seta ou no marcador.
- **Don't** criar tema escuro; o sistema é só tema claro.
