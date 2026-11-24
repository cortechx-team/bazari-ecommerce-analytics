import { useCallback, useEffect, useState } from 'react';
import { isFresh, load, peek, type Query } from '../api/cache';

interface ApiState<T> {
  data: T | null;
  /** Primeira carga, sem nada no cache: mostra esqueleto. */
  loading: boolean;
  /** Recarga com dados já na tela (troca de filtro): mantém o conteúdo e anima a transição. */
  refreshing: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Lê a consulta do cache na hora (sem esqueleto quando já foi vista ou
 * pré-carregada) e busca na rede só o que faltar. Mantém os dados antigos
 * visíveis até os novos chegarem, para os números animarem entre os dois.
 */
export function useApi<T>(query: Query<T>): ApiState<T> {
  const [data, setData] = useState<T | null>(() => peek<T>(query.key) ?? null);
  const [pending, setPending] = useState(() => !isFresh(query.key));
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    const cached = peek<T>(query.key);
    if (cached !== undefined) setData(cached);
    if (isFresh(query.key) && nonce === 0) {
      setPending(false);
      setError(null);
      return;
    }
    setPending(true);
    setError(null);
    load(query, nonce > 0)
      .then((result) => {
        if (!alive) return;
        setData(result);
        setPending(false);
      })
      .catch((err: Error) => {
        if (!alive) return;
        setError(err.message || 'Erro ao carregar os dados.');
        setPending(false);
      });
    return () => {
      alive = false;
    };
    // a chave identifica a consulta; fn muda a cada render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.key, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  return {
    data,
    loading: pending && data === null,
    refreshing: pending && data !== null,
    error,
    reload,
  };
}
