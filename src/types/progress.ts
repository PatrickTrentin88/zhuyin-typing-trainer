export type FocusSetting = 'default' | 'in_focus' | 'ignore';

export interface ProgressRecord {
  simplified: string;
  traditional: string;
  numeric: string;
  success_count_meaning: number;
  fail_count_meaning: number;
  success_count_type_writing: number;
  fail_count_type_writing: number;
  recent_results_meaning: boolean[];
  recent_results_type_writing: boolean[];
  last_tested_meaning: string;
  last_tested_type_writing: string;
  first_seen: string;
  focus_meaning: FocusSetting;
  focus_type_writing: FocusSetting;
}

const RECENT_RESULTS_CAP = 100;

export function deriveProficiency(results: boolean[], windowSize?: number): number {
  if (results.length === 0) return 0;
  const slice = windowSize ? results.slice(-windowSize) : results;
  return Math.round((slice.filter(Boolean).length / slice.length) * 100);
}

export function pushResult(results: boolean[], outcome: boolean): boolean[] {
  const updated = [...results, outcome];
  if (updated.length > RECENT_RESULTS_CAP) updated.shift();
  return updated;
}
