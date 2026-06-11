// Maps zhuyin syllable arrays to keyboard key sequences
export function zhuyinToKeys(zhuyin: string[]): string[] {
  const zhuyinToKeyMap: { [key: string]: string } = {
    ㄅ: '1',
    ㄆ: 'q',
    ㄇ: 'a',
    ㄈ: 'z',
    ㄉ: '2',
    ㄊ: 'w',
    ㄋ: 's',
    ㄌ: 'x',
    ㄍ: 'e',
    ㄎ: 'd',
    ㄏ: 'c',
    ㄐ: 'r',
    ㄑ: 'f',
    ㄒ: 'v',
    ㄓ: '5',
    ㄔ: 't',
    ㄕ: 'g',
    ㄖ: 'b',
    ㄗ: 'y',
    ㄘ: 'h',
    ㄙ: 'n',
    ㄧ: 'u',
    ㄨ: 'j',
    ㄩ: 'm',
    ㄚ: '8',
    ㄛ: 'i',
    ㄜ: 'k',
    ㄝ: ',',
    ㄞ: '9',
    ㄟ: 'o',
    ㄠ: 'l',
    ㄡ: '.',
    ㄢ: '0',
    ㄣ: 'p',
    ㄤ: ';',
    ㄥ: '/',
    ㄦ: '-',
    ˊ: '6',
    ˇ: '3',
    ˋ: '4',
    '˙': '7',
  };

  const toneChars = new Set(['ˊ', 'ˇ', 'ˋ', '˙']);
  const keys: string[] = [];
  zhuyin.forEach((zhuyinStr) => {
    let hasTone = false;
    for (let i = 0; i < zhuyinStr.length; i++) {
      const char = zhuyinStr[i];
      if (char && zhuyinToKeyMap[char]) {
        keys.push(zhuyinToKeyMap[char]);
        if (toneChars.has(char)) hasTone = true;
      }
    }
    if (!hasTone) keys.push(' '); // first tone = Space
  });
  return keys;
}
