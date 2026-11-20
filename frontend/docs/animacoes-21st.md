# Animações do dashboard (referência 21st.dev)

Pesquisa feita em https://21st.dev para animações que fazem sentido num painel de
operação (o time está trabalhando, não assistindo): movimento só para mostrar mudança de
estado, rápido (150–250 ms) e com alternativa para quem ativa "reduzir movimento" no sistema.

A conta gratuita do 21st.dev libera 2 cópias de prompt por dia; as duas foram usadas nos
componentes abaixo. Os prompts completos estão em `docs/prompts-21st/`.

## Adotadas

| Animação | Componente 21st.dev | Onde está no código | Por que |
|---|---|---|---|
| Números dos KPIs rolam do valor antigo para o novo ao trocar um filtro, já em pt-BR | **Number Flow** (Maxwell Barvian) — `@barvian/components/number-flow` · prompt em `prompts-21st/number-flow.md` | `src/components/ui/Kpi.tsx` (`@number-flow/react`) | É o momento em que o usuário precisa perceber o que mudou. Formata com `Intl` (R$ 12,7 mi, 7,9%) e respeita "reduzir movimento". |
| Barra lateral com pílula ativa que desliza entre as páginas e recolhe para uma coluna de ícones | **Sidebar** (Wensity Labs) — `@wensity/components/sidebar` · prompt em `prompts-21st/sidebar-wensity.md` | `src/components/layout/Sidebar.tsx` | Mesmo padrão do pedido (barra lateral). Adaptado sem Tailwind/shadcn: a pílula desliza por CSS `transform` em 300 ms (o original usa `layoutId` do framer-motion, que roda em JavaScript e engasga quando a página está renderizando), rótulos somem em 120 ms, largura com transição de 240 ms `cubic-bezier(0.23, 1, 0.32, 1)`. |

## Derivadas das mesmas regras (sem prompt próprio)

- **Controle segmentado** (período e métrica do gráfico): o mesmo marcador deslizante da
  barra lateral (`src/components/ui/Segmented.tsx`).
- **Troca de página**: a página nova entra na hora com fade + 4 px em 180 ms, sem esperar a
  anterior sair (`src/components/layout/Layout.tsx`).
- **Recarga por filtro**: os painéis ficam a 60% de opacidade enquanto os dados novos
  chegam (só se a resposta passar de 150 ms), sem esqueleto piscando; as barras e linhas
  deslizam do valor antigo para o novo em 300 ms.
- **Cabeçalho fixo**: ao rolar, encolhe e esconde a frase de contexto.

## Avaliadas e descartadas

- *Number Ticker* (Magic UI): só conta para cima a partir de zero no carregamento; o Number
  Flow anima entre quaisquer valores, que é o caso dos filtros.
- *Dashboard With Collapsible Sidebar* (Sonu Kumar): layout completo em tema escuro com
  cartões genéricos; só a barra lateral interessava, e a da Wensity é mais completa.
- Entradas escalonadas de cartões e efeitos ao rolar: chamam atenção sem informar nada num
  painel usado todo dia.

## Reduzir movimento

`MotionConfig reducedMotion="user"` no layout, `useReducedMotion` nos rótulos da barra
lateral e uma regra global `prefers-reduced-motion` no CSS, que zera as transições da
pílula, do marcador, das barras e da linha.

## Fluidez (por que as transições não travam)

Medido com a API Long Animation Frames do Chrome no build de produção. Antes dos ajustes,
cada clique travava a página por 60 a 180 ms antes de qualquer coisa se mover; agora o
primeiro quadro responde em menos de 10 ms.

- **Cache e pré-carregamento** (`src/api/cache.ts`): as respostas ficam em memória por
  rota + filtros; as outras páginas são pré-carregadas em segundo plano, e passar o mouse num
  item da barra lateral ou num período já busca os dados dele.
- **Renderização concorrente** (`v7_startTransition` no React Router): a página nova é
  montada em fatias, sem bloquear o clique.
- **Animações no compositor**: pílula, marcador do período, barras (`clip-path`), rótulos e
  colunas (`transform`) não refazem o layout a cada quadro.
- **Gráficos sem biblioteca**: os gráficos agora são SVG/HTML próprios, como no projeto
  Labesc, com posições calculadas e sem medir o DOM; a montagem fica mais leve e o pacote
  caiu de mais de 500 kB para cerca de 410 kB.
- **Number Flow após a pintura**: era ele que forçava o layout na troca de filtro (teste A/B:
  sem ele, o layout forçado caía de ~100 ms para ~0). Os números agora atualizam um quadro
  depois do resto da página e continuam rolando.
- **Gráficos abaixo da dobra** só montam quando a rolagem chega perto
  (`src/hooks/useNearViewport.ts`).
