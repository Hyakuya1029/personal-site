'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/*
 * 统一的数据请求 hook：loading / error / reload 一次搞定。
 *
 * 内置「请求去重 + 短期缓存」：
 *   同一个 URL 在 TTL 内只会真正发出一次请求，页面上多个组件（如 AboutCard 与 InfoSection）
 *   共享同一个 Promise；调用 reload() 时主动清除该 URL 缓存并重新拉取最新数据。
 */

interface CacheEntry {
  at: number;
  promise: Promise<unknown>;
}

const cache = new Map<string, CacheEntry>();

const DEFAULT_TTL_MS = 30_000;

export function invalidateApiCache(url: string): void {
  cache.delete(url);
}

function fetchOnce<T>(url: string, ttlMs: number, force = false): Promise<T> {
  const now = Date.now();
  if (!force) {
    const hit = cache.get(url);
    if (hit && now - hit.at < ttlMs) {
      return hit.promise as Promise<T>;
    }
  }

  const promise = fetch(url)
    .then((res) => res.json())
    .then((json) => {
      if (!json || json.success !== true) {
        throw new Error(json?.error || '请求失败');
      }
      return json.data as T;
    });

  cache.set(url, { at: now, promise });

  promise.catch(() => {
    if (cache.get(url)?.promise === promise) cache.delete(url);
  });

  return promise;
}

export interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
  reload: () => Promise<void>;
}

export function useApiData<T>(url: string, ttlMs: number = DEFAULT_TTL_MS): ApiState<T> {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: boolean }>({
    data: null,
    loading: true,
    error: false,
  });
  const aliveRef = useRef(true);

  const load = useCallback(
    async (force: boolean) => {
      setState((prev) => ({ data: force ? prev.data : null, loading: true, error: false }));
      try {
        const data = await fetchOnce<T>(url, ttlMs, force);
        if (aliveRef.current) setState({ data, loading: false, error: false });
      } catch (err) {
        console.warn(`[useApiData] ${url} 请求失败:`, err);
        if (aliveRef.current) setState((prev) => ({ data: prev.data, loading: false, error: true }));
      }
    },
    [url, ttlMs]
  );

  useEffect(() => {
    aliveRef.current = true;
    load(false);
    return () => {
      aliveRef.current = false;
    };
  }, [load]);

  const reload = useCallback(async () => {
    invalidateApiCache(url);
    await load(true);
  }, [url, load]);

  return { ...state, reload };
}
