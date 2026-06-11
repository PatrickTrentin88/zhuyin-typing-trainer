import { KeyMapping, FingerLimitationConfig } from '../../types';
import { KeyboardLayoutType } from '../keyboardLayouts';
import { Lesson, getKeysForLesson } from './lessonDefinitions';
import { filterKeysByFingerLimitation } from './fingerLimitation';
import { generateSequenceWithFingerLimitation } from './sequenceGenerator';
import { progressManager } from '../../utils/progressManager';

// Smart sequence generation functions
const calculateKeyWeight = (keyMapping: KeyMapping): number => {
  const stats = progressManager.getKeyStats(keyMapping.key);

  if (!stats) {
    // New key gets high weight (needs practice)
    return 3;
  }

  const total = stats.success_count + stats.fail_count;
  const accuracy = total > 0 ? (stats.success_count / total) * 100 : 0;

  // Base weight from accuracy (lower accuracy = higher weight)
  const accuracyWeight = total < 3 ? 3 : Math.max(0.5, ((100 - accuracy) / 100) * 3);

  // Recent performance trend (consecutive failures get higher weight)
  const recentFailures = stats.recent_results.slice(-5).filter((r) => !r).length;
  const trendWeight = recentFailures * 0.5;

  return accuracyWeight + trendWeight;
};

const weightedRandomSelection = (keys: KeyMapping[], weights: number[]): KeyMapping => {
  if (keys.length === 0) {
    throw new Error('Keys array cannot be empty');
  }

  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let random = Math.random() * totalWeight;

  for (let i = 0; i < keys.length; i++) {
    random -= weights[i]!;
    if (random <= 0) {
      return keys[i]!;
    }
  }

  // Fallback to last key
  return keys[keys.length - 1]!;
};

const generateSmartSequence = (
  lesson: Lesson,
  layout: KeyboardLayoutType = 'IT_IT',
  fingerConfig?: FingerLimitationConfig,
  customLength?: number,
): KeyMapping[] => {
  let availableKeys = getKeysForLesson(lesson, layout);

  if (fingerConfig) {
    availableKeys = filterKeysByFingerLimitation(availableKeys, fingerConfig);
  }

  if (availableKeys.length === 0) {
    availableKeys = getKeysForLesson(lesson, layout);
  }

  const sequence: KeyMapping[] = [];
  const recentKeys: string[] = [];
  const sequenceLength = customLength || lesson.sequenceLength;

  const keyWeights = availableKeys.map((key) => calculateKeyWeight(key));

  for (let i = 0; i < sequenceLength; i++) {
    let availableIndices = availableKeys
      .map((key, index) => ({ key, index, weight: keyWeights[index] || 1 }))
      .filter(({ key }) => !recentKeys.includes(key.key))
      .filter(({ key }) => availableKeys.length <= 3 || !recentKeys.includes(key.key));

    if (availableIndices.length === 0) {
      recentKeys.length = 0;
      availableIndices = availableKeys.map((key, index) => ({ key, index, weight: keyWeights[index] || 1 }));
    }

    const filteredKeys = availableIndices.map(({ key }) => key);
    const filteredWeights = availableIndices.map(({ weight }) => weight);

    if (filteredKeys.length === 0) {
      if (availableKeys.length > 0) {
        sequence.push(availableKeys[0]!);
        recentKeys.push(availableKeys[0]!.key);
        if (recentKeys.length > 2) recentKeys.shift();
      }
    } else {
      const selectedKey = weightedRandomSelection(filteredKeys, filteredWeights);
      sequence.push(selectedKey);
      recentKeys.push(selectedKey.key);
      if (recentKeys.length > 2) recentKeys.shift();
    }
  }

  return sequence;
};

export const generateAdaptiveSequence = (
  lesson: Lesson,
  layout: KeyboardLayoutType = 'IT_IT',
  fingerConfig?: FingerLimitationConfig,
  customLength?: number,
): KeyMapping[] => {
  let availableKeys = getKeysForLesson(lesson, layout);

  if (fingerConfig) {
    availableKeys = filterKeysByFingerLimitation(availableKeys, fingerConfig);
  }

  if (availableKeys.length === 0) {
    availableKeys = getKeysForLesson(lesson, layout);
  }

  // If user is new, use regular generation
  const allStats = progressManager.getAllKeyStats();
  const totalAttempts = allStats.reduce((s, k) => s + k.success_count + k.fail_count, 0);
  if (totalAttempts < 10) {
    return generateSequenceWithFingerLimitation(lesson, layout, fingerConfig, customLength);
  }

  // Use smart generation for experienced users
  return generateSmartSequence(lesson, layout, fingerConfig, customLength);
};
