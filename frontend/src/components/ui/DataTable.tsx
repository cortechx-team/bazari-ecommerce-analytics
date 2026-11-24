import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  numeric?: boolean;
  sortValue?: (row: T) => number | string;
  render?: (row: T, index: number) => ReactNode;
}

export interface DataTableProps<T> {
  caption: string;
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  limit?: number;
}

export function DataTable<T>({
  caption,
  rows,
  columns,
  rowKey,
  initialSort,
  limit,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(initialSort?.key ?? null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(initialSort?.dir ?? 'desc');
  const [expanded, setExpanded] = useState(false);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sortedRows = [...rows].sort((a, b) => {
    if (!sortKey) return 0;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return 0;
    const valA = col.sortValue ? col.sortValue(a) : (a as Record<string, unknown>)[sortKey];
    const valB = col.sortValue ? col.sortValue(b) : (b as Record<string, unknown>)[sortKey];

    if (valA === valB) return 0;
    if (valA === undefined || valA === null) return 1;
    if (valB === undefined || valB === null) return -1;

    let res = 0;
    if (typeof valA === 'number' && typeof valB === 'number') {
      res = valA - valB;
    } else {
      res = String(valA).localeCompare(String(valB));
    }
    return sortDir === 'asc' ? res : -res;
  });

  const displayRows = limit && !expanded ? sortedRows.slice(0, limit) : sortedRows;

  return (
    <div className="table-wrap">
      <table className="table" aria-label={caption}>
        <thead>
          <tr>
            {columns.map((col) => {
              const isActive = sortKey === col.key;
              return (
                <th key={col.key} className={col.numeric ? 'num' : undefined}>
                  <button
                    type="button"
                    className="sort"
                    data-active={isActive}
                    onClick={() => handleSort(col.key)}
                  >
                    <span>{col.header}</span>
                    {isActive ? (
                      sortDir === 'asc' ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )
                    ) : (
                      <ChevronsUpDown size={14} />
                    )}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, index) => (
            <tr key={rowKey(row)}>
              {columns.map((col) => {
                const content = col.render
                  ? col.render(row, index)
                  : String((row as Record<string, unknown>)[col.key] ?? '');
                return (
                  <td key={col.key} className={col.numeric ? 'num' : undefined}>
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {limit && rows.length > limit && (
        <div style={{ padding: '8px 10px', textAlign: 'center' }}>
          <button
            type="button"
            className="sort"
            style={{ width: 'auto', margin: '0 auto', fontSize: '12px', color: 'var(--petrol)', textDecoration: 'underline' }}
            onClick={() => setExpanded((exp) => !exp)}
          >
            {expanded ? 'Mostrar menos' : `Ver todas as ${rows.length} linhas`}
          </button>
        </div>
      )}
    </div>
  );
}
