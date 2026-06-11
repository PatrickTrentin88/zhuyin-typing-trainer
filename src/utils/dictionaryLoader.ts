export interface DictionaryForm {
  t: string; // traditional
  p: string; // pinyin
  n: string; // numeric pinyin
  b: string; // bopomofo
  m: string[]; // meanings
  c: string[]; // classifiers
}

export interface DictionaryEntry {
  s: string; // simplified
  nl: number | null; // new HSK level (1-7, null = not in new HSK)
  ol: number | null; // old HSK level (1-6, null = not in old HSK)
  f: number; // frequency rank
  r: string; // radical
  forms: DictionaryForm[];
}

interface DictionaryData {
  chars: DictionaryEntry[];
}

let cachedEntries: DictionaryEntry[] | null = null;
let cachedLookup: Map<string, DictionaryEntry> | null = null;

export async function loadDictionary(): Promise<DictionaryEntry[]> {
  if (cachedEntries) return cachedEntries;
  const resp = await fetch(`${import.meta.env.BASE_URL}vocabulary/dictionary/viz-data.json`);
  const data: DictionaryData = await resp.json();
  cachedEntries = data.chars;
  cachedLookup = new Map(cachedEntries.map((e) => [e.s, e]));
  return cachedEntries;
}

export function lookupEntry(simplified: string): DictionaryEntry | undefined {
  return cachedLookup?.get(simplified);
}

export function getDictionaryEntries(): DictionaryEntry[] {
  return cachedEntries ?? [];
}
