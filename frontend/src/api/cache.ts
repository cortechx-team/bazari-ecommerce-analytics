// Cache em memória das respostas da API, por rota + filtros.
// Trocar de página ou voltar a um filtro já visto não espera a rede, e as
// páginas vizinhas são pré-carregadas: é isso que deixa as transições fluidas.

interface Entry<T> {
  data?: T;
  at: number;
  promise?: Promise<T>;
}

/** Os marts são atualizados uma vez por carga; 5 min é folga suficiente. */
const STALE_MS = 5 * 60 * 1000;
const store = new Map<string, Entry<unknown>>();

export interface Query<T> {
  key: string;
  fn: (signal?: AbortSignal) => Promise<T>;
}

export function peek<T>(key: string): T | undefined {
  return store.get(key)?.data as T | undefined;
}

export function isFresh(key: string): boolean {
  const e = store.get(key);
  return !!e?.data && Date.now() - e.at < STALE_MS;
}

/** Busca (ou reaproveita a busca em andamento) e guarda o resultado. */
export function load<T>(query: Query<T>, force = false): Promise<T> {
  const e = store.get(query.key) as Entry<T> | undefined;
  if (!force && e?.promise) return e.promise;
  if (!force && e?.data !== undefined && isFresh(query.key)) return Promise.resolve(e.data);
  // Sem AbortSignal: a resposta serve ao cache mesmo se a tela mudar antes de chegar.
  const promise = query.fn().then(
    (data) => {
      store.set(query.key, { data, at: Date.now() });
      return data;
    },
    (err) => {
      const cur = store.get(query.key);
      if (cur) delete cur.promise;
      throw err;
    },
  );
  store.set(query.key, { ...(e ?? { at: 0 }), promise });
  return promise;
}

/**
 * Pré-carrega sem bloquear a interface. `idle` espera o navegador ficar ocioso
 * (páginas vizinhas); sem ele dispara na hora (hover num link ou filtro).
 */
export function prefetch<T>(query: Query<T>, { idle = false }: { idle?: boolean } = {}): void {
  if (isFresh(query.key) || store.get(query.key)?.promise) return;
  const run = () => void load(query).catch(() => undefined);
  if (!idle) run();
  else if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 200);
}
