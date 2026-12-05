import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Saved regions, on this device only (AsyncStorage). One small JSON list of
 * region keys shared by every hub; listeners keep open screens in sync.
 */
const STORAGE_KEY = 'triptape.savedRegions.v1';
const MAX_SAVED = 50;
let cache = null; // Set of keys once loaded
const listeners = new Set();

async function load() {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const list = JSON.parse(raw || '[]');
    cache = new Set(Array.isArray(list) ? list.filter((k) => typeof k === 'string') : []);
  } catch {
    cache = new Set();
  }
  return cache;
}

async function toggle(key) {
  const set = await load();
  if (set.has(key)) set.delete(key);
  else set.add(key);
  // Keep the newest MAX_SAVED.
  cache = new Set([...set].slice(-MAX_SAVED));
  listeners.forEach((fn) => fn(cache));
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...cache])).catch(() => {});
  return cache.has(key);
}

export function useRegionBookmark(regionKey) {
  const [saved, setSaved] = useState(Boolean(cache?.has(regionKey)));

  useEffect(() => {
    let on = true;
    const sync = (set) => on && setSaved(set.has(regionKey));
    load().then(sync);
    listeners.add(sync);
    return () => {
      on = false;
      listeners.delete(sync);
    };
  }, [regionKey]);

  const toggleSaved = useCallback(() => {
    setSaved((s) => !s); // optimistic
    return toggle(regionKey);
  }, [regionKey]);

  return { saved, toggleSaved };
}
