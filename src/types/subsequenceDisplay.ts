export enum SubsequenceDisplayMode {
  ALWAYS = 'always',
  LEARNING_ONLY = 'learning_only',
  NEVER = 'never',
}

const LEARNING_THRESHOLD = { minimumAttempts: 10, requiredAccuracy: 90 };

export function shouldShowAid(mode: SubsequenceDisplayMode, proficiency?: number, totalAttempts?: number): boolean {
  if (mode === SubsequenceDisplayMode.ALWAYS) return true;
  if (mode === SubsequenceDisplayMode.NEVER) return false;
  if (totalAttempts == null || proficiency == null) return true;
  return !(totalAttempts >= LEARNING_THRESHOLD.minimumAttempts && proficiency >= LEARNING_THRESHOLD.requiredAccuracy);
}
