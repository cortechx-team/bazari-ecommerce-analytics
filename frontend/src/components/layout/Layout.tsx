import { MotionConfig, motion } from 'motion/react';
import { LayoutDashboard, ShoppingBag, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { USE_MOCK } from '../../api/client';
import { prefetch } from '../../api/cache';
import { filterOptionsQuery, metaQuery, PAGE_QUERIES } from '../../api/endpoints';
import { useFilters } from '../../context/FiltersContext';
import { useApi } from '../../hooks/useApi';
import { formatDateTime } from '../../lib/format';
import { PageHead } from './PageHead';
import { Sidebar, type NavPage } from './Sidebar';

const PAGES: (NavPage & { description: string })[] = [
  {
    path: '/visao-geral',
    label: 'Visão geral',
    icon: LayoutDashboard,
    description: 'Receita, atraso e clientes num só lugar: o que mudou e onde olhar primeiro.',
  },
  {
    path: '/comercial',
    label: 'Comercial',
    icon: ShoppingBag,
    description: 'Quando e o que vendemos, como os clientes pagam e quem volta a comprar.',
  },
  {
    path: '/logistica',
    label: 'Logística',
    icon: Truck,
    description: 'Onde as entregas atrasam, quanto custa o frete e quais categorias pesam mais.',
  },
];

const STORAGE_KEY = 'bazari:sidebar-collapsed';

function initialCollapsed(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) return saved === '1';
  } catch {
    /* armazenamento indisponível */
  }
  return window.matchMedia('(max-width: 860px)').matches;
}

export function Layout() {
  const { pathname } = useLocation();
  const current = PAGES.find((p) => pathname.startsWith(p.path)) ?? PAGES[0];
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  const { filters } = useFilters();
  const options = useApi(filterOptionsQuery());
  const meta = useApi(metaQuery());

  // Pré-carrega as outras duas páginas com os filtros atuais: trocar de página
  // pela barra lateral já encontra os dados prontos.
  useEffect(() => {
    for (const [path, query] of Object.entries(PAGE_QUERIES)) {
      if (path !== current.path) prefetch(query(filters), { idle: true });
    }
  }, [filters, current.path]);

  useEffect(() => {
    document.title = `${current.label} · Bazari`;
  }, [current.label]);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(STORAGE_KEY, c ? '0' : '1');
      } catch {
        /* armazenamento indisponível */
      }
      return !c;
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <div className="shell">
        <Sidebar pages={PAGES} collapsed={collapsed} onToggle={toggle} isMock={USE_MOCK} />

        <div className="main">
          <PageHead title={current.label} description={current.description} options={options.data} />

          <main className="content container" id="conteudo">
            {/* Sem esperar a página anterior sair: a nova entra na hora, só com um fade curto */}
            <motion.div
              key={current.path}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet />
            </motion.div>
          </main>

          <footer className="footer">
            <div className="container">
              <span>
                Fonte dos dados: <code>cortechx_dw</code> · marts (via API)
                {USE_MOCK && ' · exibindo dados de exemplo'}
              </span>
              <span>
                Última atualização:{' '}
                {meta.data ? formatDateTime(meta.data.lastUpdated) : meta.error ? 'indisponível' : '…'}
              </span>
            </div>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
