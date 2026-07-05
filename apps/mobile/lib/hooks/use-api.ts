import { useCallback, useEffect, useState } from "react";
import { apiClient, ApiOfflineError } from "@/lib/api/client";
import { getCacheAge } from "@/lib/cache/local-cache";

interface UseApiOptions<T> {
  cacheKey?: string;
  loadFromCache?: () => Promise<T | null>;
  saveToCache?: (data: T) => Promise<void>;
}

interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  offline: boolean;
  cacheAgeMs: number | null;
  refetch: () => Promise<void>;
}

export function useApi<T>(path: string | null, options: UseApiOptions<T> = {}): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [cacheAgeMs, setCacheAgeMs] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<T>(path);
      if (res.error) {
        setError(res.error.message);
      } else if (res.data !== null) {
        setData(res.data);
        setOffline(false);
        if (options.saveToCache) await options.saveToCache(res.data);
      }
    } catch (e) {
      if (e instanceof ApiOfflineError) {
        setOffline(true);
        if (options.loadFromCache) {
          const cached = await options.loadFromCache();
          if (cached) setData(cached);
        }
        if (options.cacheKey) {
          setCacheAgeMs(await getCacheAge(options.cacheKey));
        }
      } else {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, offline, cacheAgeMs, refetch: fetchData };
}
