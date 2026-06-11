import { KeyMapping, FingerLimitationConfig } from '../../types';
import { KeyboardLayoutType } from '../keyboardLayouts';
import { Lesson, getKeysForLesson } from './lessonDefinitions';
import { filterKeysByFingerLimitation } from './fingerLimitation';

export const generateSequenceWithFingerLimitation = (
  lesson: Lesson,
  layout: KeyboardLayoutType = 'IT_IT',
  fingerConfig?: FingerLimitationConfig,
  customLength?: number,
): KeyMapping[] => {
  let availableKeys = getKeysForLesson(lesson, layout);

  if (fingerConfig) {
    availableKeys = filterKeysByFingerLimitation(availableKeys, fingerConfig);
  }

  // If no keys available after filtering, fall back to unrestricted
  if (availableKeys.length === 0) {
    availableKeys = getKeysForLesson(lesson, layout);
  }

  const sequence: KeyMapping[] = [];
  const sequenceLength = customLength || lesson.sequenceLength;

  for (let i = 0; i < sequenceLength; i++) {
    const randomIndex = Math.floor(Math.random() * availableKeys.length);
    sequence.push(availableKeys[randomIndex]!);
  }

  return sequence;
};
