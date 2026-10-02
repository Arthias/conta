import AsyncStorage from '@react-native-async-storage/async-storage';

import { ContaData, emptyData, parseStored } from './data';

// One key, whole document per write: the closest thing to atomic AsyncStorage
// offers, and two keys can never disagree (PLAN.md §3.2).
const KEY = 'conta:data';

export type LoadResult = { ok: true; data: ContaData } | { ok: false; error: string };

export async function loadData(): Promise<LoadResult> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw == null) return { ok: true, data: emptyData() };
    return { ok: true, data: parseStored(raw) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function saveData(data: ContaData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}
