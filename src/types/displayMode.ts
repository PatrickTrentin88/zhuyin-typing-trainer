export type DisplayMode =
  | 'hidden'
  | 'key'
  | 'zhuyin_sound'
  | 'zhuyin_symbol'
  | 'zhuyin_sound_key'
  | 'zhuyin_symbol_key'
  | 'zhuyin_symbol_sound'
  | 'zhuyin_sound_symbol';

export const DISPLAY_MODE_LABELS: Record<DisplayMode, string> = {
  hidden: 'Hidden',
  key: 'Key',
  zhuyin_sound: 'Zhuyin (sound)',
  zhuyin_symbol: 'Zhuyin (symbol)',
  zhuyin_symbol_sound: 'Zhuyin (symbol + sound)',
  zhuyin_sound_symbol: 'Zhuyin (sound + symbol)',
  zhuyin_sound_key: 'Zhuyin (sound) + Key',
  zhuyin_symbol_key: 'Zhuyin (symbol) + Key',
};

const ZHUYIN_SOUND_MAP: Record<string, string> = {
  ㄅ: 'b',
  ㄆ: 'p',
  ㄇ: 'm',
  ㄈ: 'f',
  ㄉ: 'd',
  ㄊ: 't',
  ㄋ: 'n',
  ㄌ: 'l',
  ㄍ: 'g',
  ㄎ: 'k',
  ㄏ: 'h',
  ㄐ: 'j',
  ㄑ: 'q',
  ㄒ: 'x',
  ㄓ: 'zh',
  ㄔ: 'ch',
  ㄕ: 'sh',
  ㄖ: 'r',
  ㄗ: 'z',
  ㄘ: 'c',
  ㄙ: 's',
  ㄧ: 'i',
  ㄨ: 'u',
  ㄩ: 'yu',
  ㄚ: 'a',
  ㄛ: 'o',
  ㄜ: 'e',
  ㄝ: 'eh',
  ㄞ: 'ai',
  ㄟ: 'ei',
  ㄠ: 'ao',
  ㄡ: 'ou',
  ㄢ: 'an',
  ㄣ: 'en',
  ㄤ: 'ang',
  ㄥ: 'eng',
  ㄦ: 'er',
  ㄭ: 'ir',
};

function zhuyinToSound(zhuyin: string): string {
  return ZHUYIN_SOUND_MAP[zhuyin] ?? zhuyin;
}

export function getDisplayText(
  mode: DisplayMode,
  zhuyin: string | undefined,
  key: string,
): { primary: string; secondary?: string } {
  switch (mode) {
    case 'hidden':
      return { primary: key };
    case 'key':
      return { primary: key };
    case 'zhuyin_sound':
      return { primary: zhuyin ? zhuyinToSound(zhuyin) : key };
    case 'zhuyin_symbol':
      return { primary: zhuyin || key };
    case 'zhuyin_symbol_sound':
      return zhuyin ? { primary: zhuyin, secondary: zhuyinToSound(zhuyin) } : { primary: key };
    case 'zhuyin_sound_symbol':
      return zhuyin ? { primary: zhuyinToSound(zhuyin), secondary: zhuyin } : { primary: key };
    case 'zhuyin_sound_key':
      return zhuyin ? { primary: zhuyinToSound(zhuyin), secondary: key } : { primary: key };
    case 'zhuyin_symbol_key':
      return zhuyin ? { primary: zhuyin, secondary: key } : { primary: key };
  }
}
