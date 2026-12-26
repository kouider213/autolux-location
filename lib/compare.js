// 26/12 : comparer jusqu'à 3 voitures + voitures déjà regardées. Gardé dans le navigateur du visiteur, aucun compte, rien d'envoyé.
import { useState, useEffect, useCallback } from 'react';

const KEY = 'fik:compare', SEEN = 'fik:seen', EVT = 'fik:listchange';
export const MAX_COMPARE = 3;
const read = (key) => { try { const a = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } };
const write = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)); window.dispatchEvent(new Event(EVT)); } catch { /* navigation privée */ } };

function useList(key) {
  const [ids, setIds] = useState([]);
  useEffect(() => {
    const sync = () => setIds(read(key));
    sync();
    window.addEventListener(EVT, sync); window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener('storage', sync); };
  }, [key]);
  return ids;
}

export function useCompare() {
  const ids = useList(KEY);
  const toggle = useCallback((id) => {
    const cur = read(KEY), k = String(id);
    // 4e voiture : elle remplace la plus ancienne, le bouton ne reste jamais sans effet
    write(KEY, cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k].slice(-MAX_COMPARE));
  }, []);
  const clear = useCallback(() => write(KEY, []), []);
  return { ids, toggle, clear, has: (id) => ids.includes(String(id)) };
}

export const useSeen = () => useList(SEEN);
export function addSeen(id) { const k = String(id); write(SEEN, [k, ...read(SEEN).filter((x) => x !== k)].slice(0, 8)); }
