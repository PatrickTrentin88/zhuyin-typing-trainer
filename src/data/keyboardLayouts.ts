import { KeyMapping, Hand, Finger, Position, Row, Type } from '../types';

// Standard Zhuyin keyboard layout based on Taiwan standard
// This follows the official layout where symbols are arranged column-wise
// Reference: https://en.wikipedia.org/wiki/File:Keyboard_layout_Zhuyin.svg

export const US_EN_LAYOUT: KeyMapping[] = [
  // Number row - Tones and some phonemes
  {
    key: '1',
    zhuyin: 'ㄅ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '2',
    zhuyin: 'ㄉ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '3',
    zhuyin: 'ˇ',
    properties: { hand: Hand.LEFT, finger: Finger.MIDDLE, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '4',
    zhuyin: 'ˋ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '5',
    zhuyin: 'ㄓ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.PHONEME },
  },
  {
    key: '6',
    zhuyin: 'ˊ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '7',
    zhuyin: '˙',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '8',
    zhuyin: 'ㄚ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '9',
    zhuyin: 'ㄞ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '0',
    zhuyin: 'ㄢ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '-',
    zhuyin: 'ㄦ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },

  // Top row (QWERTY)
  {
    key: 'q',
    zhuyin: 'ㄆ',
    properties: { hand: Hand.LEFT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'w',
    zhuyin: 'ㄊ',
    properties: { hand: Hand.LEFT, finger: Finger.RING, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'e',
    zhuyin: 'ㄍ',
    properties: { hand: Hand.LEFT, finger: Finger.MIDDLE, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'r',
    zhuyin: 'ㄐ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 't',
    zhuyin: 'ㄔ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'y',
    zhuyin: 'ㄗ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'u',
    zhuyin: 'ㄧ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'i',
    zhuyin: 'ㄛ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.TOP,
      type: Type.PHONEME,
    },
  },
  {
    key: 'o',
    zhuyin: 'ㄟ',
    properties: { hand: Hand.RIGHT, finger: Finger.RING, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'p',
    zhuyin: 'ㄣ',
    properties: { hand: Hand.RIGHT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },

  // Home row (ASDF)
  {
    key: 'a',
    zhuyin: 'ㄇ',
    properties: { hand: Hand.LEFT, finger: Finger.SMALL, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 's',
    zhuyin: 'ㄋ',
    properties: { hand: Hand.LEFT, finger: Finger.RING, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'd',
    zhuyin: 'ㄎ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'f',
    zhuyin: 'ㄑ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'g',
    zhuyin: 'ㄕ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'h',
    zhuyin: 'ㄘ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'j',
    zhuyin: 'ㄨ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'k',
    zhuyin: 'ㄜ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'l',
    zhuyin: 'ㄠ',
    properties: { hand: Hand.RIGHT, finger: Finger.RING, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: ';',
    zhuyin: 'ㄤ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },

  // Bottom row (ZXCV)
  {
    key: 'z',
    zhuyin: 'ㄈ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'x',
    zhuyin: 'ㄌ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'c',
    zhuyin: 'ㄏ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'v',
    zhuyin: 'ㄒ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'b',
    zhuyin: 'ㄖ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.BOTTOM, type: Type.PHONEME },
  },
  {
    key: 'n',
    zhuyin: 'ㄙ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.SIDE,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'm',
    zhuyin: 'ㄩ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: ',',
    zhuyin: 'ㄝ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: '.',
    zhuyin: 'ㄡ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: '/',
    zhuyin: 'ㄥ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },

  // Space for first tone
  { key: ' ', zhuyin: 'ˉ', properties: { finger: Finger.THUMB, position: Position.CENTER, type: Type.TONE } },
];

// Italian QWERTY layout - same as US English since Italian uses QWERTY
export const IT_IT_LAYOUT: KeyMapping[] = [
  // Number row - Tones and some phonemes
  {
    key: '1',
    zhuyin: 'ㄅ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '2',
    zhuyin: 'ㄉ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '3',
    zhuyin: 'ˇ',
    properties: { hand: Hand.LEFT, finger: Finger.MIDDLE, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '4',
    zhuyin: 'ˋ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '5',
    zhuyin: 'ㄓ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.PHONEME },
  },
  {
    key: '6',
    zhuyin: 'ˊ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '7',
    zhuyin: '˙',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '8',
    zhuyin: 'ㄚ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '9',
    zhuyin: 'ㄞ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '0',
    zhuyin: 'ㄢ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '-',
    zhuyin: 'ㄦ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },

  // Top row (QWERTY)
  {
    key: 'q',
    zhuyin: 'ㄆ',
    properties: { hand: Hand.LEFT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'w',
    zhuyin: 'ㄊ',
    properties: { hand: Hand.LEFT, finger: Finger.RING, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'e',
    zhuyin: 'ㄍ',
    properties: { hand: Hand.LEFT, finger: Finger.MIDDLE, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'r',
    zhuyin: 'ㄐ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 't',
    zhuyin: 'ㄔ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'y',
    zhuyin: 'ㄗ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'u',
    zhuyin: 'ㄧ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'i',
    zhuyin: 'ㄛ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.TOP,
      type: Type.PHONEME,
    },
  },
  {
    key: 'o',
    zhuyin: 'ㄟ',
    properties: { hand: Hand.RIGHT, finger: Finger.RING, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'p',
    zhuyin: 'ㄣ',
    properties: { hand: Hand.RIGHT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'è',
    zhuyin: 'ㄤ',
    properties: { hand: Hand.RIGHT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },

  // Home row (ASDF)
  {
    key: 'a',
    zhuyin: 'ㄇ',
    properties: { hand: Hand.LEFT, finger: Finger.SMALL, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 's',
    zhuyin: 'ㄋ',
    properties: { hand: Hand.LEFT, finger: Finger.RING, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'd',
    zhuyin: 'ㄎ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'f',
    zhuyin: 'ㄑ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'g',
    zhuyin: 'ㄕ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'h',
    zhuyin: 'ㄘ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'j',
    zhuyin: 'ㄨ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'k',
    zhuyin: 'ㄜ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'l',
    zhuyin: 'ㄠ',
    properties: { hand: Hand.RIGHT, finger: Finger.RING, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'ò',
    zhuyin: 'ㄤ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },

  // Bottom row (ZXCV)
  {
    key: 'z',
    zhuyin: 'ㄈ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'x',
    zhuyin: 'ㄌ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'c',
    zhuyin: 'ㄏ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'v',
    zhuyin: 'ㄒ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'b',
    zhuyin: 'ㄖ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.BOTTOM, type: Type.PHONEME },
  },
  {
    key: 'n',
    zhuyin: 'ㄙ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.SIDE,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'm',
    zhuyin: 'ㄩ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: ',',
    zhuyin: 'ㄝ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: '.',
    zhuyin: 'ㄡ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: '-',
    zhuyin: 'ㄥ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },

  // Space for first tone
  { key: ' ', zhuyin: 'ˉ', properties: { finger: Finger.THUMB, position: Position.CENTER, type: Type.TONE } },
];

// German QWERTZ layout - adapted for German keyboard with Y/Z swap
export const DE_DE_LAYOUT: KeyMapping[] = [
  // Number row - Tones and some phonemes
  {
    key: '1',
    zhuyin: 'ㄅ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '2',
    zhuyin: 'ㄉ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '3',
    zhuyin: 'ˇ',
    properties: { hand: Hand.LEFT, finger: Finger.MIDDLE, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '4',
    zhuyin: 'ˋ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '5',
    zhuyin: 'ㄓ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.PHONEME },
  },
  {
    key: '6',
    zhuyin: 'ˊ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '7',
    zhuyin: '˙',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.CENTER, row: Row.NUMBER, type: Type.TONE },
  },
  {
    key: '8',
    zhuyin: 'ㄚ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '9',
    zhuyin: 'ㄞ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: '0',
    zhuyin: 'ㄢ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },
  {
    key: 'ß',
    zhuyin: 'ㄦ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.NUMBER,
      type: Type.PHONEME,
    },
  },

  // Top row (QWERTZ)
  {
    key: 'q',
    zhuyin: 'ㄆ',
    properties: { hand: Hand.LEFT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'w',
    zhuyin: 'ㄊ',
    properties: { hand: Hand.LEFT, finger: Finger.RING, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'e',
    zhuyin: 'ㄍ',
    properties: { hand: Hand.LEFT, finger: Finger.MIDDLE, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'r',
    zhuyin: 'ㄐ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 't',
    zhuyin: 'ㄔ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'z',
    zhuyin: 'ㄗ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'u',
    zhuyin: 'ㄧ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'i',
    zhuyin: 'ㄛ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.TOP,
      type: Type.PHONEME,
    },
  },
  {
    key: 'o',
    zhuyin: 'ㄟ',
    properties: { hand: Hand.RIGHT, finger: Finger.RING, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'p',
    zhuyin: 'ㄣ',
    properties: { hand: Hand.RIGHT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },
  {
    key: 'ü',
    zhuyin: 'ㄤ',
    properties: { hand: Hand.RIGHT, finger: Finger.SMALL, position: Position.CENTER, row: Row.TOP, type: Type.PHONEME },
  },

  // Home row (ASDF)
  {
    key: 'a',
    zhuyin: 'ㄇ',
    properties: { hand: Hand.LEFT, finger: Finger.SMALL, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 's',
    zhuyin: 'ㄋ',
    properties: { hand: Hand.LEFT, finger: Finger.RING, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'd',
    zhuyin: 'ㄎ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'f',
    zhuyin: 'ㄑ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'g',
    zhuyin: 'ㄕ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'h',
    zhuyin: 'ㄘ',
    properties: { hand: Hand.RIGHT, finger: Finger.INDEX, position: Position.SIDE, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'j',
    zhuyin: 'ㄨ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'k',
    zhuyin: 'ㄜ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },
  {
    key: 'l',
    zhuyin: 'ㄠ',
    properties: { hand: Hand.RIGHT, finger: Finger.RING, position: Position.CENTER, row: Row.HOME, type: Type.PHONEME },
  },
  {
    key: 'ö',
    zhuyin: 'ㄤ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.HOME,
      type: Type.PHONEME,
    },
  },

  // Bottom row (YXCV) - Note: Y and Z are swapped in German layout
  {
    key: 'y',
    zhuyin: 'ㄈ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'x',
    zhuyin: 'ㄌ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'c',
    zhuyin: 'ㄏ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'v',
    zhuyin: 'ㄒ',
    properties: {
      hand: Hand.LEFT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'b',
    zhuyin: 'ㄖ',
    properties: { hand: Hand.LEFT, finger: Finger.INDEX, position: Position.SIDE, row: Row.BOTTOM, type: Type.PHONEME },
  },
  {
    key: 'n',
    zhuyin: 'ㄙ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.SIDE,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: 'm',
    zhuyin: 'ㄩ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.INDEX,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: ',',
    zhuyin: 'ㄝ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.MIDDLE,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: '.',
    zhuyin: 'ㄡ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.RING,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },
  {
    key: '-',
    zhuyin: 'ㄥ',
    properties: {
      hand: Hand.RIGHT,
      finger: Finger.SMALL,
      position: Position.CENTER,
      row: Row.BOTTOM,
      type: Type.PHONEME,
    },
  },

  // Space for first tone
  { key: ' ', zhuyin: 'ˉ', properties: { finger: Finger.THUMB, position: Position.CENTER, type: Type.TONE } },
];

export type KeyboardLayoutType = 'US_EN' | 'IT_IT' | 'DE_DE';

export const KEYBOARD_LAYOUTS = {
  US_EN: US_EN_LAYOUT,
  IT_IT: IT_IT_LAYOUT,
  DE_DE: DE_DE_LAYOUT,
} as const;

export const getKeyboardLayout = (layout: KeyboardLayoutType): KeyMapping[] => {
  return KEYBOARD_LAYOUTS[layout];
};

export const getKeyMapping = (key: string, layout: KeyboardLayoutType = 'US_EN'): KeyMapping | undefined => {
  return KEYBOARD_LAYOUTS[layout].find((mapping) => mapping.key === key);
};
