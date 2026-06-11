import { KeyMapping } from '../../types';
import { getKeyboardLayout, KeyboardLayoutType } from '../keyboardLayouts';

export interface Lesson {
  id: string;
  title: string;
  description: string;
  targetKeys: string[];
  sequenceLength: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export const LESSONS: Lesson[] = [
  {
    id: 'home-row-left',
    title: 'Home Row - Left Hand',
    description: 'Learn the foundation keys under your left hand fingers',
    targetKeys: ['a', 's', 'd', 'f'], // ㄇ ㄋ ㄎ ㄑ
    sequenceLength: 15,
    difficulty: 'beginner',
  },
  {
    id: 'home-row-right',
    title: 'Home Row - Right Hand',
    description: 'Master the home row keys for your right hand',
    targetKeys: ['j', 'k', 'l'], // ㄨ ㄜ ㄠ
    sequenceLength: 15,
    difficulty: 'beginner',
  },
  {
    id: 'home-row-complete',
    title: 'Home Row - Both Hands',
    description: 'Combine left and right hand home row keys',
    targetKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
    sequenceLength: 18,
    difficulty: 'beginner',
  },
  {
    id: 'top-row-left',
    title: 'Top Row - Left Hand',
    description: 'Add the top row keys to your left hand repertoire',
    targetKeys: ['q', 'w', 'e', 'r'], // ㄆ ㄊ ㄍ ㄐ
    sequenceLength: 15,
    difficulty: 'beginner',
  },
  {
    id: 'top-row-right',
    title: 'Top Row - Right Hand',
    description: 'Master the top row keys for your right hand',
    targetKeys: ['u', 'i', 'o', 'p'], // ㄧ ㄛ ㄟ ㄣ
    sequenceLength: 15,
    difficulty: 'beginner',
  },
  {
    id: 'home-top-combined',
    title: 'Home + Top Rows',
    description: 'Practice vertical finger movement between home and top rows',
    targetKeys: ['q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'u', 'i', 'o', 'p', 'j', 'k', 'l'],
    sequenceLength: 18,
    difficulty: 'intermediate',
  },
  {
    id: 'bottom-row-left',
    title: 'Bottom Row - Left Hand',
    description: 'Add the bottom row keys to complete your left hand training',
    targetKeys: ['z', 'x', 'c', 'v'], // ㄈ ㄌ ㄏ ㄒ
    sequenceLength: 15,
    difficulty: 'intermediate',
  },
  {
    id: 'bottom-row-right',
    title: 'Bottom Row - Right Hand',
    description: 'Master the bottom row keys for your right hand',
    targetKeys: ['n', 'm', ',', '.'], // ㄙ ㄩ ㄝ ㄡ
    sequenceLength: 15,
    difficulty: 'intermediate',
  },
  {
    id: 'three-rows-complete',
    title: 'All Letter Rows',
    description: 'Practice all letter keys across three rows',
    targetKeys: [
      'q',
      'w',
      'e',
      'r',
      'a',
      's',
      'd',
      'f',
      'z',
      'x',
      'c',
      'v',
      'u',
      'i',
      'o',
      'p',
      'j',
      'k',
      'l',
      'n',
      'm',
      ',',
      '.',
    ],
    sequenceLength: 20,
    difficulty: 'intermediate',
  },
  {
    id: 'number-row-basic',
    title: 'Number Row - Basic',
    description: 'Learn the number row keys and tone markers',
    targetKeys: ['1', '2', '3', '4', '5'], // ㄅ ㄉ ˇ ˋ ㄓ
    sequenceLength: 15,
    difficulty: 'intermediate',
  },
  {
    id: 'number-row-complete',
    title: 'Number Row - Complete',
    description: 'Master all number row keys',
    targetKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    sequenceLength: 18,
    difficulty: 'intermediate',
  },
  {
    id: 'full-keyboard',
    title: 'Full Keyboard',
    description: 'Practice with all available keys',
    targetKeys: [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '0',
      'q',
      'w',
      'e',
      'r',
      't',
      'y',
      'u',
      'i',
      'o',
      'p',
      'a',
      's',
      'd',
      'f',
      'g',
      'h',
      'j',
      'k',
      'l',
      'z',
      'x',
      'c',
      'v',
      'b',
      'n',
      'm',
      ',',
      '.',
      '-',
      "'",
    ],
    sequenceLength: 24,
    difficulty: 'advanced',
  },
];

export const getLessonById = (id: string): Lesson | undefined => {
  return LESSONS.find((lesson) => lesson.id === id);
};

export const getKeysForLesson = (lesson: Lesson, layout: KeyboardLayoutType = 'IT_IT'): KeyMapping[] => {
  const keyboardLayout = getKeyboardLayout(layout);
  return lesson.targetKeys
    .map((key) => keyboardLayout.find((mapping) => mapping.key === key))
    .filter((mapping): mapping is KeyMapping => mapping !== undefined);
};
