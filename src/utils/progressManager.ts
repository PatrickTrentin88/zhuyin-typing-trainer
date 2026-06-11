import { ProgressRecord, FocusSetting } from '../types/progress';
import { DictionaryEntry } from './dictionaryLoader';

const DB_NAME = 'zhuyin_trainer';
const DB_VERSION = 2;
const STORE_NAME = 'progress';
const KEY_STATS_STORE = 'key_stats';
const MAX_RECENT = 100;

interface KeyStatsRecord {
  key: string;
  success_count: number;
  fail_count: number;
  recent_results: boolean[];
}

function makeEmptyRecord(
  simplified: string,
  traditional: string,
  numeric: string,
  focus: FocusSetting,
): ProgressRecord {
  return {
    simplified,
    traditional,
    numeric,
    success_count_meaning: 0,
    fail_count_meaning: 0,
    success_count_type_writing: 0,
    fail_count_type_writing: 0,
    recent_results_meaning: [],
    recent_results_type_writing: [],
    last_tested_meaning: '',
    last_tested_type_writing: '',
    first_seen: new Date().toISOString(),
    focus_meaning: focus,
    focus_type_writing: focus,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(KEY_STATS_STORE)) {
        db.createObjectStore(KEY_STATS_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbGetAll(db: IDBDatabase): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbPut(db: IDBDatabase, key: string, record: ProgressRecord): void {
  const tx = db.transaction(STORE_NAME, 'readwrite');
  tx.objectStore(STORE_NAME).put({ key, ...record });
}

function dbPutAll(db: IDBDatabase, entries: Map<string, ProgressRecord>): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    entries.forEach((record, key) => store.put({ key, ...record }));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

class ProgressManager {
  private progressMap: Map<string, ProgressRecord> = new Map();
  private keyStatsMap: Map<string, KeyStatsRecord> = new Map();
  private db: IDBDatabase | null = null;

  createKey(simplified: string, traditional: string, numeric: string): string {
    return `${simplified}_${traditional}_${numeric}`;
  }

  async load(): Promise<void> {
    try {
      this.db = await openDB();
      const rows = await dbGetAll(this.db);

      if (rows.length > 0) {
        rows.forEach((r: any) => {
          if (!r.recent_results_meaning) r.recent_results_meaning = [];
          if (!r.recent_results_type_writing) r.recent_results_type_writing = [];
          if (!r.focus_meaning) r.focus_meaning = r.excluded_from_meaning ? 'ignore' : 'default';
          if (!r.focus_type_writing) r.focus_type_writing = r.excluded_from_type_writing ? 'ignore' : 'default';
          delete r.proficiency_meaning;
          delete r.proficiency_type_writing;
          delete r.streak_meaning;
          delete r.streak_type_writing;
          delete r.total_exercises_meaning;
          delete r.total_exercises_type_writing;
          delete r.excluded_from_meaning;
          delete r.excluded_from_type_writing;
          delete r.priority;
          const key = r.key || this.createKey(r.simplified, r.traditional, r.numeric);
          delete r.key;
          this.progressMap.set(key, r as ProgressRecord);
        });
        console.log(`Loaded ${this.progressMap.size} progress records from IndexedDB`);
      } else {
        // Migrate from localStorage if available
        const stored = localStorage.getItem('user_progress');
        if (stored) {
          const records = JSON.parse(stored);
          records.forEach((r: any) => {
            if (!r.recent_results_meaning) r.recent_results_meaning = [];
            if (!r.recent_results_type_writing) r.recent_results_type_writing = [];
            if (!r.focus_meaning) r.focus_meaning = r.excluded_from_meaning ? 'ignore' : 'default';
            if (!r.focus_type_writing) r.focus_type_writing = r.excluded_from_type_writing ? 'ignore' : 'default';
            delete r.proficiency_meaning;
            delete r.proficiency_type_writing;
            delete r.streak_meaning;
            delete r.streak_type_writing;
            delete r.total_exercises_meaning;
            delete r.total_exercises_type_writing;
            delete r.excluded_from_meaning;
            delete r.excluded_from_type_writing;
            delete r.priority;
            const key = this.createKey(r.simplified, r.traditional, r.numeric);
            this.progressMap.set(key, r as ProgressRecord);
          });
          await dbPutAll(this.db, this.progressMap);
          localStorage.removeItem('user_progress');
          console.log(`Migrated ${this.progressMap.size} records from localStorage to IndexedDB`);
        }
      }
    } catch (error) {
      console.error('Error loading progress:', error);
    }

    // Load key stats
    try {
      if (this.db) {
        const tx = this.db.transaction(KEY_STATS_STORE, 'readonly');
        const req = tx.objectStore(KEY_STATS_STORE).getAll();
        await new Promise<void>((resolve) => {
          req.onsuccess = () => {
            req.result.forEach((r: any) => this.keyStatsMap.set(r.key, r));
            resolve();
          };
          req.onerror = () => resolve();
        });
      }
    } catch {
      /* key_stats store may not exist yet */
    }
  }

  get(simplified: string, traditional: string, numeric: string): ProgressRecord | undefined {
    return this.progressMap.get(this.createKey(simplified, traditional, numeric));
  }

  getByKey(key: string): ProgressRecord | undefined {
    return this.progressMap.get(key);
  }

  update(simplified: string, traditional: string, numeric: string, updates: Partial<ProgressRecord>): void {
    const key = this.createKey(simplified, traditional, numeric);
    const existing = this.progressMap.get(key);

    const record = existing
      ? { ...existing, ...updates }
      : { ...makeEmptyRecord(simplified, traditional, numeric, 'default'), ...updates };

    this.progressMap.set(key, record);
    if (this.db) dbPut(this.db, key, record);
  }

  save(): void {
    // Bulk save — used by initialize/reset
    if (this.db) dbPutAll(this.db, this.progressMap);
  }

  getAllRecords(): ProgressRecord[] {
    return Array.from(this.progressMap.values());
  }

  getSize(): number {
    return this.progressMap.size;
  }

  initializeFromDictionary(entries: DictionaryEntry[]): void {
    let added = false;
    for (const entry of entries) {
      entry.forms.forEach((form, idx) => {
        const key = this.createKey(entry.s, form.t, form.n);
        if (!this.progressMap.has(key)) {
          const focus: FocusSetting = idx === 0 ? 'default' : 'ignore';
          this.progressMap.set(key, makeEmptyRecord(entry.s, form.t, form.n, focus));
          added = true;
        }
      });
    }
    if (added) this.save();
  }

  resetAllFromDictionary(entries: DictionaryEntry[]): void {
    const oldMap = new Map(this.progressMap);
    this.progressMap.clear();

    for (const entry of entries) {
      entry.forms.forEach((form, idx) => {
        const key = this.createKey(entry.s, form.t, form.n);
        const old = oldMap.get(key);
        const defaultFocus: FocusSetting = idx === 0 ? 'default' : 'ignore';
        const record = makeEmptyRecord(entry.s, form.t, form.n, defaultFocus);
        record.focus_meaning = old?.focus_meaning ?? defaultFocus;
        record.focus_type_writing = old?.focus_type_writing ?? defaultFocus;
        this.progressMap.set(key, record);
      });
    }
    this.save();
  }

  // --- Key Stats ---

  getKeyStats(key: string): KeyStatsRecord | undefined {
    return this.keyStatsMap.get(key);
  }

  getAllKeyStats(): KeyStatsRecord[] {
    return Array.from(this.keyStatsMap.values());
  }

  recordKeyAttempt(key: string, correct: boolean): void {
    let rec = this.keyStatsMap.get(key);
    if (!rec) rec = { key, success_count: 0, fail_count: 0, recent_results: [] };
    if (correct) rec.success_count++;
    else rec.fail_count++;
    rec.recent_results.push(correct);
    if (rec.recent_results.length > MAX_RECENT) rec.recent_results.shift();
    this.keyStatsMap.set(key, rec);
    if (this.db) {
      const tx = this.db.transaction(KEY_STATS_STORE, 'readwrite');
      tx.objectStore(KEY_STATS_STORE).put(rec);
    }
  }

  resetAllKeyStats(): void {
    this.keyStatsMap.clear();
    if (this.db) {
      const tx = this.db.transaction(KEY_STATS_STORE, 'readwrite');
      tx.objectStore(KEY_STATS_STORE).clear();
    }
  }

  resetMeaningStats(): void {
    for (const record of this.progressMap.values()) {
      record.success_count_meaning = 0;
      record.fail_count_meaning = 0;
      record.recent_results_meaning = [];
      record.last_tested_meaning = '';
    }
    this.save();
  }

  importKeyStats(records: KeyStatsRecord[]): void {
    this.resetAllKeyStats();
    for (const rec of records) {
      this.keyStatsMap.set(rec.key, rec);
      if (this.db) {
        const tx = this.db.transaction(KEY_STATS_STORE, 'readwrite');
        tx.objectStore(KEY_STATS_STORE).put(rec);
      }
    }
  }
}

export const progressManager = new ProgressManager();

window.addEventListener('beforeunload', () => progressManager.save());
