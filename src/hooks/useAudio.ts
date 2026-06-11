import { useCallback, useRef, useEffect } from 'react';

// List of all Zhuyin characters for preloading
const ZHUYIN_CHARACTERS = [
  'ㄅ',
  'ㄆ',
  'ㄇ',
  'ㄈ',
  'ㄉ',
  'ㄊ',
  'ㄋ',
  'ㄌ',
  'ㄍ',
  'ㄎ',
  'ㄏ',
  'ㄐ',
  'ㄑ',
  'ㄒ',
  'ㄓ',
  'ㄔ',
  'ㄕ',
  'ㄖ',
  'ㄗ',
  'ㄘ',
  'ㄙ',
  'ㄚ',
  'ㄛ',
  'ㄜ',
  'ㄝ',
  'ㄞ',
  'ㄟ',
  'ㄠ',
  'ㄡ',
  'ㄢ',
  'ㄣ',
  'ㄤ',
  'ㄥ',
  'ㄦ',
  'ㄧ',
  'ㄨ',
  'ㄩ',
];

export const useAudio = () => {
  const audioCache = useRef<Map<string, HTMLAudioElement>>(new Map());
  const currentAudio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const preloadAudio = async () => {
      for (const character of ZHUYIN_CHARACTERS) {
        try {
          const audio = new Audio(`${import.meta.env.BASE_URL}/audio/${character}.mp3`);
          audio.volume = 0.7;
          audio.preload = 'auto';
          await new Promise((resolve, reject) => {
            audio.addEventListener('canplaythrough', resolve, { once: true });
            audio.addEventListener('error', reject, { once: true });
            audio.load();
          });
          audioCache.current.set(character, audio);
        } catch (error) {
          console.warn(`Failed to preload audio for ${character}:`, error);
        }
      }
    };
    preloadAudio();
    return () => {
      audioCache.current.forEach((audio) => {
        audio.pause();
        audio.src = '';
      });
      audioCache.current.clear();
    };
  }, []);

  const playAudio = useCallback((zhuyinCharacter: string) => {
    try {
      if (currentAudio.current) {
        currentAudio.current.pause();
        currentAudio.current.currentTime = 0;
      }
      let audio = audioCache.current.get(zhuyinCharacter);
      if (!audio) {
        audio = new Audio(`${import.meta.env.BASE_URL}/audio/${zhuyinCharacter}.mp3`);
        audio.volume = 0.7;
        audioCache.current.set(zhuyinCharacter, audio);
      }
      audio.currentTime = 0;
      currentAudio.current = audio;
      audio.play().catch((error) => {
        console.warn(`Could not play audio for ${zhuyinCharacter}:`, error);
      });
    } catch (error) {
      console.warn(`Audio error for ${zhuyinCharacter}:`, error);
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (currentAudio.current) {
      currentAudio.current.pause();
      currentAudio.current.currentTime = 0;
      currentAudio.current = null;
    }
  }, []);

  return { playAudio, stopAudio };
};
