import { DictionaryEntry, DictionaryForm, getDictionaryEntries, lookupEntry } from './dictionaryLoader';
import { progressManager } from './progressManager';
import { deriveProficiency } from '../types/progress';
import { IntermediateModeSettings } from './settingsManager';

interface ExerciseItem {
  simplified: string;
  traditional: string;
  numeric: string;
  bopomofo: string;
  meanings: string[];
  hskLevel: number | null;
}

// Module-level settings, set per buildExercise call
let _min = 0;
let _max = 99;
let _window = 20;

function isExcluded(results: boolean[]): boolean {
  const prof = deriveProficiency(results, _window);
  return prof < _min || prof > _max;
}

/**
 * Select N characters from the dictionary based on settings and progress,
 * then build a shuffled exercise of N × repetitions items.
 */
export function buildExercise(
  settings: Pick<
    IntermediateModeSettings,
    | 'enabledHskLevels'
    | 'numCharacters'
    | 'numRepetitions'
    | 'learningPoolSize'
    | 'proficiencyMin'
    | 'proficiencyMax'
    | 'graduationWindow'
  >,
): ExerciseItem[] {
  _min = settings.proficiencyMin;
  _max = settings.proficiencyMax;
  _window = settings.graduationWindow;
  const selected = selectCharacters(settings.enabledHskLevels, settings.numCharacters, settings.learningPoolSize);
  const exercise: ExerciseItem[] = [];
  for (let i = 0; i < settings.numRepetitions; i++) {
    exercise.push(...selected);
  }
  return shuffle(exercise);
}

/**
 * Select up to N characters:
 * 1. Collect ALL "in_focus" characters within proficiency range from enabled HSK levels
 * 2. Pick randomly from those first
 * 3. If not enough, fill from the sliding window of eligible characters
 */
function selectCharacters(enabledHskLevels: number[], n: number, poolSize: number): ExerciseItem[] {
  const entries = getDictionaryEntries();
  const levelSet = new Set(enabledHskLevels);
  const pool = entries.filter((e) => e.nl !== null && levelSet.has(e.nl));

  // Step 1: Collect all in_focus forms (bypass window)
  const inFocusItems: ExerciseItem[] = [];
  const inFocusSeen = new Set<string>();

  for (const entry of pool) {
    if (inFocusSeen.has(entry.s)) continue;

    for (const form of entry.forms) {
      const record = progressManager.get(entry.s, form.t, form.n);
      const focus = record?.focus_type_writing ?? getDefaultFocus(entry, form);
      if (focus !== 'in_focus') continue;
      if (record && isExcluded(record.recent_results_type_writing)) continue;

      // For multi-char, resolve dependencies
      if (entry.s.length > 1) {
        const blocking = findBlockingConstituent(entry);
        if (blocking) {
          if (inFocusSeen.has(blocking.s)) break;
          const bForm = pickNonIgnoredForm(blocking);
          if (!bForm) break;
          inFocusSeen.add(blocking.s);
          inFocusItems.push(toExerciseItem(blocking, bForm));
        } else {
          inFocusSeen.add(entry.s);
          inFocusItems.push(toExerciseItem(entry, form));
        }
      } else {
        inFocusSeen.add(entry.s);
        inFocusItems.push(toExerciseItem(entry, form));
      }
      break; // one form per character
    }
  }

  const selected: ExerciseItem[] = [];
  const selectedSimplified = new Set<string>();

  // Step 2: Pick from in_focus, least recently tested first
  for (const item of sortByLastTested(inFocusItems)) {
    if (selected.length >= n) break;
    selected.push(item);
    selectedSimplified.add(item.simplified);
  }

  // Step 3: Fill remaining from the sliding window, least recently tested first
  if (selected.length < n) {
    const window = buildSelectionWindow(enabledHskLevels, poolSize, selectedSimplified);
    for (const item of sortByLastTested(window)) {
      if (selected.length >= n) break;
      selected.push(item);
      selectedSimplified.add(item.simplified);
    }
  }

  return selected;
}

/** Non-default forms are "ignore" by default unless the user changed them. */
function getDefaultFocus(entry: DictionaryEntry, form: DictionaryForm): string {
  return form === pickForm(entry) ? 'default' : 'ignore';
}

/** Pick the first non-ignored form within proficiency range for a character. */
function pickNonIgnoredForm(entry: DictionaryEntry): DictionaryForm | undefined {
  for (const form of entry.forms) {
    const record = progressManager.get(entry.s, form.t, form.n);
    const focus = record?.focus_type_writing ?? getDefaultFocus(entry, form);
    if (focus === 'ignore') continue;
    if (record && isExcluded(record.recent_results_type_writing)) continue;
    return form;
  }
  return undefined;
}

/**
 * Build a window of up to poolSize eligible characters.
 * Walks the dictionary in order (lowest HSK first), resolves dependencies,
 * and collects characters within proficiency range and not ignored.
 */
function buildSelectionWindow(enabledHskLevels: number[], poolSize: number, exclude: Set<string>): ExerciseItem[] {
  const entries = getDictionaryEntries();
  const levelSet = new Set(enabledHskLevels);
  const pool = entries.filter((e) => e.nl !== null && levelSet.has(e.nl));

  const window: ExerciseItem[] = [];
  const seen = new Set<string>(exclude);

  for (const entry of pool) {
    if (window.length >= poolSize) break;

    const item = resolveEntry(entry, seen);
    if (!item) continue;

    seen.add(item.simplified);
    window.push(item);
  }

  return window;
}

/**
 * Resolve a dictionary entry into an ExerciseItem, handling:
 * - Skip if already seen
 * - Skip if all non-ignored forms are outside proficiency range
 * - Multi-char dependency: substitute blocking constituent
 */
function resolveEntry(entry: DictionaryEntry, seen: Set<string>): ExerciseItem | null {
  if (seen.has(entry.s)) return null;

  const form = pickNonIgnoredForm(entry);
  if (!form) return null;

  if (entry.s.length === 1) {
    return toExerciseItem(entry, form);
  }

  const blocking = findBlockingConstituent(entry);
  if (!blocking) {
    return toExerciseItem(entry, form);
  }

  if (seen.has(blocking.s)) return null;
  const bForm = pickNonIgnoredForm(blocking);
  if (!bForm) return null;

  return toExerciseItem(blocking, bForm);
}

function findBlockingConstituent(entry: DictionaryEntry): DictionaryEntry | null {
  const chars = [...entry.s];
  for (const ch of chars) {
    const constituent = lookupEntry(ch);
    if (!constituent) continue;

    const hasBlockingForm = constituent.forms.some((form) => {
      const record = progressManager.get(ch, form.t, form.n);
      if (record?.focus_type_writing === 'ignore') return false;
      if (record && isExcluded(record.recent_results_type_writing)) return false;
      return true;
    });

    if (hasBlockingForm) return constituent;
  }
  return null;
}

function toExerciseItem(entry: DictionaryEntry, form: DictionaryForm): ExerciseItem {
  return {
    simplified: entry.s,
    traditional: form.t,
    numeric: form.n,
    bopomofo: form.b,
    meanings: form.m,
    hskLevel: entry.nl,
  };
}

/** Pick the first form whose pinyin doesn't start with a capital letter (proper noun). */
function pickForm(entry: DictionaryEntry): DictionaryForm | undefined {
  return entry.forms.find((f) => f.p && f.p[0] !== f.p[0]?.toUpperCase()) ?? entry.forms[0];
}

function sortByLastTested(items: ExerciseItem[]): ExerciseItem[] {
  return [...items].sort((a, b) => {
    const ra = progressManager.get(a.simplified, a.traditional, a.numeric);
    const rb = progressManager.get(b.simplified, b.traditional, b.numeric);
    const ta = ra?.last_tested_type_writing || '';
    const tb = rb?.last_tested_type_writing || '';
    return ta.localeCompare(tb); // empty string (never tested) sorts first
  });
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i]!, a[j]!] = [a[j]!, a[i]!];
  }
  return a;
}
