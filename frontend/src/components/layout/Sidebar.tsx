// Barra lateral adaptada do componente "Sidebar" (Wensity Labs, 21st.dev):
// pílula ativa que desliza entre os itens (CSS transform, 300 ms), rótulos que
// somem em 120 ms e largura com transição CSS de 240 ms ao recolher.

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { prefetch } from '../../api/cache';
import { PAGE_QUERIES } from '../../api/endpoints';
import { useFilters } from '../../context/FiltersContext';
import { Logo } from './Logo';

export interface NavPage {
  path: string;
  label: string;
  icon: LucideIcon;
}

interface Props {
  pages: NavPage[];
  collapsed: boolean;
  onToggle: () => void;
  isMock: boolean;
}

const EASE: [number, number, number, number] = [0.23, 1, 0.32, 1];

function Label({ show, children }: { show: boolean; children: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.12, ease: EASE }}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function Sidebar({ pages, collapsed, onToggle, isMock }: Props) {
  const { pathname, search } = useLocation();
  const { filters } = useFilters();
  const warm = (path: string) => PAGE_QUERIES[path] && prefetch(PAGE_QUERIES[path](filters));
  // Destino clicado: a pílula já vai para ele enquanto a página nova renderiza
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => setTarget(null), [pathname]);
  const activePath = target ?? pathname;
  const activeIndex = pages.findIndex((p) => activePath.startsWith(p.path));

  return (
    <aside
      className="sidebar"
      style={{ width: collapsed ? 'var(--sb-closed)' : 'var(--sb-open)' }}
      data-collapsed={collapsed}
    >
      <NavLink to={`/visao-geral${search}`} className="sidebar__brand" aria-label="Bazari — Visão geral">
        <Logo compact={collapsed} />
      </NavLink>

      <nav className="sidebar__nav" aria-label="Páginas do dashboard">
        {activeIndex >= 0 && (
          <span className="sidebar__pill" aria-hidden="true" style={{ transform: `translateY(${activeIndex * 46}px)` }} />
        )}
        {pages.map((p) => {
          const active = activePath.startsWith(p.path);
          return (
            <NavLink
              key={p.path}
              to={`${p.path}${search}`}
              className="sidebar__item"
              aria-current={active ? 'page' : undefined}
              title={collapsed ? p.label : undefined}
              onClick={() => setTarget(p.path)}
              onMouseEnter={() => warm(p.path)}
              onFocus={() => warm(p.path)}
            >
              <p.icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <Label show={!collapsed}>{p.label}</Label>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar__foot">
        <div
          className={`sidebar__status${isMock ? '' : ' sidebar__status--live'}`}
          title={
            isMock
              ? 'A API do Render ainda não está configurada. Os números são ilustrativos.'
              : 'Dados carregados da API.'
          }
        >
          <span className="sidebar__dot" aria-hidden="true" />
          <Label show={!collapsed}>{isMock ? 'Dados de exemplo' : 'Dados da API'}</Label>
          {collapsed && <span className="sr-only">{isMock ? 'Dados de exemplo' : 'Dados da API'}</span>}
        </div>
        <button
          type="button"
          className="sidebar__toggle"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
        >
          {collapsed ? <PanelLeftOpen size={18} strokeWidth={1.8} /> : <PanelLeftClose size={18} strokeWidth={1.8} />}
          <Label show={!collapsed}>Recolher</Label>
        </button>
      </div>
    </aside>
  );
}
