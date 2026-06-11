import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Keyboard from './Keyboard';
import InfoPanel from './InfoPanel';
import Dictionary from './Dictionary';
import MeaningExercise from './MeaningExercise';
import { zhuyinToKeys } from '../data/characterSets';
import { KeyboardLayoutType, getKeyMapping } from '../data/keyboardLayouts';
import { DisplayMode, DISPLAY_MODE_LABELS, getDisplayText } from '../types/displayMode';
import { FingerLimitationType } from '../types';
import { useAudio } from '../hooks/useAudio';
import { loadDictionary, lookupEntry, getDictionaryEntries } from '../utils/dictionaryLoader';
import { DictChar } from '../utils/dictionaryRenderer';
import { buildExercise } from '../utils/exerciseBuilder';
import { progressManager } from '../utils/progressManager';
import { settingsManager, IntermediateModeSettings } from '../utils/settingsManager';
import { pushResult, deriveProficiency } from '../types/progress';
import {
  getLessonById,
  generateAdaptiveSequence,
  createFingerLimitationConfig,
  LESSONS,
  getFingerLimitationLabel,
} from '../data/lessons';
import { SubsequenceDisplayMode, shouldShowAid } from '../types/subsequenceDisplay';

/* ---- Unified exercise item ---- */

interface TrainerItem {
  expectedKeys: string[];
  label: string; // display text for the tile (zhuyin symbol or chinese character(s))
  simplified?: string; // simplified character (for dictionary lookup)
  bopomofo?: string; // bopomofo string for form matching
  syllableBoundaries: Set<number>; // indices where a new syllable starts (for visual grouping)
  onComplete?: (hadError: boolean) => void;
}

type ExerciseLevel = 'basic' | 'intermediate' | 'meaning' | 'dictionary';

const PAGE_SIZE = 10;
const ALL_HSK_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const HSK_COLORS: Record<number, string> = {
  1: '#e91e63',
  2: '#f44336',
  3: '#ff9800',
  4: '#ffc107',
  5: '#8bc34a',
  6: '#4caf50',
  7: '#00bcd4',
  8: '#00bcd4',
  9: '#00bcd4',
};

/* ---- Key-to-zhuyin map (for subsequence display) ---- */

const KEY_TO_ZHUYIN: Record<string, string> = {
  '1': 'ㄅ',
  q: 'ㄆ',
  a: 'ㄇ',
  z: 'ㄈ',
  '2': 'ㄉ',
  w: 'ㄊ',
  s: 'ㄋ',
  x: 'ㄌ',
  e: 'ㄍ',
  d: 'ㄎ',
  c: 'ㄏ',
  r: 'ㄐ',
  f: 'ㄑ',
  v: 'ㄒ',
  '5': 'ㄓ',
  t: 'ㄔ',
  g: 'ㄕ',
  b: 'ㄖ',
  y: 'ㄗ',
  h: 'ㄘ',
  n: 'ㄙ',
  u: 'ㄧ',
  j: 'ㄨ',
  m: 'ㄩ',
  '8': 'ㄚ',
  i: 'ㄛ',
  k: 'ㄜ',
  ',': 'ㄝ',
  '9': 'ㄞ',
  o: 'ㄟ',
  l: 'ㄠ',
  '.': 'ㄡ',
  '0': 'ㄢ',
  p: 'ㄣ',
  ';': 'ㄤ',
  '/': 'ㄥ',
  '-': 'ㄦ',
  '6': 'ˊ',
  '3': 'ˇ',
  '4': 'ˋ',
  '7': '˙',
};

const EMPTY_BOUNDARIES = new Set<number>();

/* ---- Exercise builders ---- */

function buildBasicExercise(
  lessonId: string,
  layout: KeyboardLayoutType,
  fingerLimitation: FingerLimitationType,
  length: number,
): TrainerItem[] {
  const lesson = getLessonById(lessonId);
  if (!lesson) return [];
  const fingerConfig = createFingerLimitationConfig(fingerLimitation);
  const seq = generateAdaptiveSequence(lesson, layout, fingerConfig, length);
  return seq.map((km) => ({
    expectedKeys: [km.key],
    label: km.zhuyin || km.key.toUpperCase(),
    syllableBoundaries: EMPTY_BOUNDARIES,
  }));
}

function buildIntermediateExercise(
  intSettings: import('../utils/settingsManager').IntermediateModeSettings,
  showTraditional: boolean,
): TrainerItem[] {
  const items = buildExercise(intSettings);
  return items.map((item) => {
    const syllables = item.bopomofo.split(' ');
    const keys = zhuyinToKeys(syllables);
    const boundaries = new Set<number>();
    let offset = 0;
    for (const s of syllables) {
      if (offset > 0) boundaries.add(offset);
      offset += zhuyinToKeys([s]).length;
    }
    return {
      expectedKeys: keys,
      label: showTraditional ? item.traditional : item.simplified,
      simplified: item.simplified,
      bopomofo: item.bopomofo,
      syllableBoundaries: boundaries,
      onComplete: (hadError: boolean) => {
        const record = progressManager.get(item.simplified, item.traditional, item.numeric);
        const prev = record?.recent_results_type_writing ?? [];
        const wasCorrect = !hadError;
        progressManager.update(item.simplified, item.traditional, item.numeric, {
          recent_results_type_writing: pushResult(prev, wasCorrect),
          success_count_type_writing: (record?.success_count_type_writing ?? 0) + (wasCorrect ? 1 : 0),
          fail_count_type_writing: (record?.fail_count_type_writing ?? 0) + (wasCorrect ? 0 : 1),
          last_tested_type_writing: new Date().toISOString(),
        });
      },
    };
  });
}

/* ---- Component ---- */

interface ZhuyinTrainerProps {
  showTraditional?: boolean;
  onToggleScript?: () => void;
}

const ZhuyinTrainer: React.FC<ZhuyinTrainerProps> = ({ showTraditional = false, onToggleScript }) => {
  const appSettings = settingsManager.load();

  // Mode
  const [level, setLevel] = useState<ExerciseLevel>(appSettings.exerciseMode as ExerciseLevel);

  // Shared settings
  const [keyboardLayout, setKeyboardLayout] = useState<KeyboardLayoutType>(appSettings.keyboardLayout);
  const [keyboardDisplayMode, setKeyboardDisplayMode] = useState<DisplayMode>(appSettings.keyboardDisplayMode);
  const [sequenceDisplayMode, setSequenceDisplayMode] = useState<DisplayMode>(appSettings.sequenceDisplayMode);
  const [enableAudio, setEnableAudio] = useState(appSettings.enableAudio);
  const [audioOnCompletion, setAudioOnCompletion] = useState(appSettings.audioOnCompletion);
  const [showStatistics, setShowStatistics] = useState(false);
  const [showKeyHint, setShowKeyHint] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [appDataOpen, setAppDataOpen] = useState(false);
  const importRef = React.useRef<HTMLInputElement>(null);
  const [dictMounted, setDictMounted] = useState(appSettings.exerciseMode === 'dictionary');
  const [dictSearch, setDictSearch] = useState('');
  const [dictLevels, setDictLevels] = useState(() => new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
  const [audioOnSelection, setAudioOnSelection] = useState(appSettings.audioOnSelection);
  const [infoChar, setInfoChar_] = useState<DictChar | null>(null);
  const [infoFormIndex, setInfoFormIndex] = useState(0);
  const setInfoChar = useCallback((c: DictChar | null) => {
    setInfoChar_(c);
    updateShared({ infoPanelOpen: c !== null });
  }, []);

  // Basic-specific settings
  const [lessonId, setLessonId] = useState(appSettings.basic.lessonId);
  const [fingerLimitation, setFingerLimitation] = useState<FingerLimitationType>(appSettings.basic.fingerLimitation);
  const [sequenceLength, setSequenceLength] = useState(appSettings.basic.sequenceLength);

  // Intermediate-specific settings
  const [intSettings, setIntSettings] = useState<IntermediateModeSettings>(appSettings.intermediate);
  const [meaningPairs, setMeaningPairs] = useState(appSettings.meaning.exerciseCharacters);
  const [meaningLevels, setMeaningLevels] = useState(() => new Set(appSettings.meaning.enabledHskLevels));
  const [meaningPoolSize, setMeaningPoolSize] = useState(appSettings.meaning.learningPoolSize);
  const [meaningGradWindow, setMeaningGradWindow] = useState(appSettings.meaning.graduationWindow);
  const [meaningProfMin, setMeaningProfMin] = useState(appSettings.meaning.proficiencyMin);
  const [meaningProfMax, setMeaningProfMax] = useState(appSettings.meaning.proficiencyMax);
  const [meaningStatsVersion, setMeaningStatsVersion] = useState(0);
  const [meaningSession, setMeaningSession] = useState({ correct: 0, total: 0 });
  const [dictionaryReady, setDictionaryReady] = useState(false);
  const [subsequenceDisplayMode, setSubsequenceDisplayMode] = useState<SubsequenceDisplayMode>(
    appSettings.subsequenceDisplayMode as SubsequenceDisplayMode,
  );
  const [dictZhuyinMode, setDictZhuyinMode] = useState<SubsequenceDisplayMode>(
    appSettings.dictionaryZhuyinMode as SubsequenceDisplayMode,
  );

  // Exercise state
  const [exercise, setExercise] = useState<TrainerItem[]>([]);
  const [itemIndex, setItemIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [filledTiles, setFilledTiles] = useState<boolean[]>([]);
  const [charHadError, setCharHadError] = useState(false);
  const [showSubsequenceOnError, setShowSubsequenceOnError] = useState(false);

  // Input feedback
  const [correctKeys, setCorrectKeys] = useState<string[]>([]);
  const [incorrectKeys, setIncorrectKeys] = useState<string[]>([]);
  const [keyScore, setKeyScore] = useState({ correct: 0, total: 0 });
  const [charScore, setCharScore] = useState({ correct: 0, total: 0 });

  const { playAudio } = useAudio();

  // Load dictionary on mount
  useEffect(() => {
    loadDictionary().then(() => setDictionaryReady(true));
  }, []);

  // Restore info panel if it was open
  const restoredInfoPanel = React.useRef(false);
  useEffect(() => {
    if (restoredInfoPanel.current || !appSettings.infoPanelOpen || level !== 'intermediate' || exercise.length === 0)
      return;
    restoredInfoPanel.current = true;
    const item = exercise[itemIndex];
    if (!item) return;
    const entry = lookupEntry(item.simplified || item.label);
    if (entry) {
      const fi = entry.forms.findIndex((f) => f.b === item.bopomofo);
      setInfoFormIndex(fi >= 0 ? fi : 0);
      setInfoChar(entry as unknown as DictChar);
    }
  }, [exercise]);

  // Current item and key
  const currentItem = exercise[itemIndex];
  const currentKey = currentItem?.expectedKeys[subIndex];

  // Build / rebuild exercise
  const rebuild = useCallback(() => {
    let items: TrainerItem[];
    if (level === 'basic') {
      items = buildBasicExercise(lessonId, keyboardLayout, fingerLimitation, sequenceLength);
    } else {
      if (!dictionaryReady) return;
      items = buildIntermediateExercise(intSettings, showTraditional);
    }
    setExercise(items);
    setItemIndex(0);
    setSubIndex(0);
    setCharHadError(false);
  }, [
    level,
    lessonId,
    keyboardLayout,
    fingerLimitation,
    sequenceLength,
    dictionaryReady,
    intSettings,
    showTraditional,
  ]);

  useEffect(() => {
    rebuild();
  }, [rebuild]);

  // Reset filled tiles when item changes
  useEffect(() => {
    if (currentItem) {
      setFilledTiles(new Array(currentItem.expectedKeys.length).fill(false));
      setShowSubsequenceOnError(false);
      setCharHadError(false);
    }
  }, [currentItem, itemIndex]);

  // Advance to next item or rebuild
  const advanceItem = useCallback(() => {
    const next = itemIndex + 1;
    if (next >= exercise.length) {
      rebuild();
    } else {
      setItemIndex(next);
      setSubIndex(0);
      if (infoChar && level === 'intermediate') {
        const nextItem = exercise[next]!;
        const entry = lookupEntry(nextItem.simplified || nextItem.label);
        if (entry) {
          const fi = entry.forms.findIndex((f) => f.b === nextItem.bopomofo);
          setInfoFormIndex(fi >= 0 ? fi : 0);
          setInfoChar(entry as unknown as DictChar);
        }
      }
    }
  }, [itemIndex, exercise, rebuild, infoChar, level]);

  // Key press handler
  useEffect(() => {
    if (!currentKey || !currentItem) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      if (level === 'dictionary' || level === 'meaning') return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key === 'Escape') {
        setInfoChar(null);
        return;
      }
      if (['Tab', 'CapsLock', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      if (event.key.startsWith('F')) return;
      event.preventDefault();

      const pressed = event.key.toLowerCase();

      // Audio
      const mapping = getKeyMapping(pressed, keyboardLayout);
      if (mapping && enableAudio) playAudio(mapping.zhuyin);

      if (pressed === currentKey) {
        // Correct
        progressManager.recordKeyAttempt(currentKey, true);
        setKeyScore((prev) => ({ correct: prev.correct + 1, total: prev.total + 1 }));
        setCorrectKeys([pressed]);
        setFilledTiles((prev) => {
          const n = [...prev];
          n[subIndex] = true;
          return n;
        });
        setIncorrectKeys([]);
        setTimeout(() => setCorrectKeys([]), 100);

        const nextSub = subIndex + 1;
        if (nextSub >= currentItem.expectedKeys.length) {
          // Item complete
          const hadError = charHadError;
          if (audioOnCompletion && level === 'intermediate') {
            const u = new SpeechSynthesisUtterance(currentItem.label);
            u.lang = showTraditional ? 'zh-TW' : 'zh-CN';
            u.rate = 0.8;
            speechSynthesis.speak(u);
          }
          currentItem.onComplete?.(hadError);
          setCharScore((prev) => ({ correct: prev.correct + (hadError ? 0 : 1), total: prev.total + 1 }));
          advanceItem();
        } else {
          setSubIndex(nextSub);
        }
      } else {
        // Incorrect
        progressManager.recordKeyAttempt(currentKey, false);
        setKeyScore((prev) => ({ correct: prev.correct, total: prev.total + 1 }));
        setCharHadError(true);
        setIncorrectKeys([pressed]);
        if (subsequenceDisplayMode === SubsequenceDisplayMode.LEARNING_ONLY) {
          setShowSubsequenceOnError(true);
        }
        setTimeout(() => setIncorrectKeys([]), 1000);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [
    currentKey,
    currentItem,
    subIndex,
    charHadError,
    keyboardLayout,
    playAudio,
    enableAudio,
    audioOnCompletion,
    level,
    showTraditional,
    advanceItem,
    subsequenceDisplayMode,
  ]);

  const handleKeyClick = (key: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  };

  // Accuracy
  const keyAccuracy = keyScore.total > 0 ? Math.round((keyScore.correct / keyScore.total) * 100) : 0;
  const charAccuracy = charScore.total > 0 ? Math.round((charScore.correct / charScore.total) * 100) : 0;

  // Subsequence visibility (intermediate only)
  const shouldShowSubsequence_ = useMemo(() => {
    if (level === 'basic') return true;
    if (!currentItem) return false;
    const record = progressManager.get(currentItem.simplified || currentItem.label, currentItem.label, '');
    const prof = record
      ? deriveProficiency(record.recent_results_type_writing, intSettings.graduationWindow)
      : undefined;
    const total = record ? record.success_count_type_writing + record.fail_count_type_writing : undefined;
    return shouldShowAid(subsequenceDisplayMode, prof, total) || showSubsequenceOnError;
  }, [level, currentItem, subsequenceDisplayMode, showSubsequenceOnError]);

  // Pagination (intermediate)
  const pageStart = Math.floor(itemIndex / PAGE_SIZE) * PAGE_SIZE;
  const pageItems = exercise.slice(pageStart, pageStart + PAGE_SIZE);
  const indexInPage = itemIndex - pageStart;

  // Persist helpers
  const updateShared = (v: Partial<Parameters<typeof settingsManager.updateShared>[0]>) =>
    settingsManager.updateShared(v);

  // Loading/empty states handled inline in the sequence box

  const pageRef = React.useRef<HTMLDivElement>(null);
  const [pageScale, setPageScale] = React.useState(1);
  const [winWidth, setWinWidth] = React.useState(window.innerWidth);
  const baseWidth = sidebarOpen ? 1400 : 1076;
  const naturalWidth = Math.max(baseWidth, winWidth);
  React.useEffect(() => {
    const update = () => {
      setWinWidth(window.innerWidth);
      setPageScale(Math.min(1, window.innerWidth / baseWidth));
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [baseWidth]);

  return (
    <div
      className="dark-theme"
      ref={pageRef}
      style={{ position: 'fixed', inset: 0, background: '#0a0e27', overflow: 'hidden' }}
    >
      <div
        style={{
          width: naturalWidth,
          height: `${100 / pageScale}%`,
          transform: `scale(${pageScale})`,
          transformOrigin: 'top left',
          display: 'flex',
          gap: 24,
          padding: '24px 24px 14px 24px',
        }}
      >
        {/* Sidebar */}
        {sidebarOpen ? (
          <div style={sidebarStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>Zhuyin Typing Trainer</span>
              <button
                onClick={() => setSidebarOpen(false)}
                style={{
                  background: 'rgba(220,60,60,0.2)',
                  border: '1px solid rgba(220,60,60,0.4)',
                  color: '#e05555',
                  cursor: 'pointer',
                  fontSize: 20,
                  padding: '4px 10px',
                  borderRadius: 6,
                }}
                title="Hide sidebar"
              >
                ✕
              </button>
            </div>
            {onToggleScript && (
              <button
                onClick={onToggleScript}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  color: '#fff',
                  cursor: 'pointer',
                  fontSize: 13,
                  padding: '4px 10px',
                  borderRadius: 6,
                  marginTop: 8,
                  alignSelf: 'flex-start',
                }}
              >
                {showTraditional ? '繁 Traditional' : '简 Simplified'}
              </button>
            )}
            <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)', margin: '4px 0 10px 0' }} />
            <div style={{ marginBottom: 10, flexShrink: 0 }}>
              <button
                onClick={() => {
                  setDictMounted(true);
                  setLevel('dictionary');
                }}
                style={{
                  ...backBtnStyle,
                  background: level === 'dictionary' ? '#64b5f6' : '#81c784',
                  color: '#0a0e27',
                  marginBottom: 0,
                }}
              >
                📖 Dictionary
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                paddingBottom: 10,
              }}
            >
              {/* Exercise Mode */}
              <SidebarSection label="Exercise Mode">
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['basic', 'intermediate', 'meaning'] as ExerciseLevel[]).map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        const fromDict = level === 'dictionary';
                        setLevel(l);
                        updateShared({ exerciseMode: l });
                        if (!fromDict) {
                          setKeyScore({ correct: 0, total: 0 });
                          setCharScore({ correct: 0, total: 0 });
                        }
                        if (l === 'basic') {
                          setInfoChar_(null);
                          restoredInfoPanel.current = false;
                        }
                      }}
                      style={{
                        ...pillStyle,
                        background: level === l ? '#64b5f6' : 'rgba(255,255,255,0.05)',
                        color: level === l ? '#0a0e27' : '#fff',
                      }}
                    >
                      {l === 'basic' ? 'Basic' : l === 'intermediate' ? 'Intermediate' : 'Meaning'}
                    </button>
                  ))}
                </div>
              </SidebarSection>

              {/* Mode-specific settings */}
              {level === 'dictionary' ? (
                <SidebarSection label="Dictionary">
                  <SidebarLabel>HSK Levels</SidebarLabel>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                      <label
                        key={l}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 14,
                          cursor: 'pointer',
                          padding: '5px 10px',
                          background: 'rgba(255,255,255,0.05)',
                          borderRadius: 4,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={dictLevels.has(l)}
                          onChange={() =>
                            setDictLevels((prev) => {
                              const n = new Set(prev);
                              if (n.has(l)) n.delete(l);
                              else n.add(l);
                              return n;
                            })
                          }
                          style={{ cursor: 'pointer' }}
                        />
                        <div
                          style={{ width: 12, height: 12, borderRadius: 3, background: HSK_COLORS[l] || '#00bcd4' }}
                        />
                        {l}
                      </label>
                    ))}
                  </div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      marginTop: 12,
                      fontSize: 14,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={audioOnSelection}
                      onChange={(e) => {
                        setAudioOnSelection(e.target.checked);
                        updateShared({ audioOnSelection: e.target.checked });
                      }}
                    />
                    Audio on selection
                  </label>
                  <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)', margin: '12px 0' }} />
                  <input
                    type="text"
                    placeholder="Search character or pinyin..."
                    value={dictSearch}
                    onChange={(e) => setDictSearch(e.target.value.toLowerCase())}
                    style={{
                      width: '100%',
                      padding: 10,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(255,255,255,0.05)',
                      color: '#fff',
                      borderRadius: 6,
                      fontSize: 14,
                      boxSizing: 'border-box',
                    }}
                  />
                  <div style={{ marginTop: 12, fontSize: 11, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
                    <strong>Click</strong> to view details
                    <br />
                    <strong>Ctrl+Click</strong> to focus mode
                  </div>
                </SidebarSection>
              ) : level === 'meaning' ? (
                <SidebarSection label="Meaning Settings">
                  <SidebarLabel>HSK Levels</SidebarLabel>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                      <label
                        key={l}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 14,
                          cursor: 'pointer',
                          padding: '5px 10px',
                          background: 'rgba(255,255,255,0.05)',
                          borderRadius: 4,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={meaningLevels.has(l)}
                          onChange={() =>
                            setMeaningLevels((prev) => {
                              const n = new Set(prev);
                              if (n.has(l)) n.delete(l);
                              else n.add(l);
                              settingsManager.updateMeaning({ enabledHskLevels: [...n] });
                              return n;
                            })
                          }
                          style={{ cursor: 'pointer' }}
                        />
                        <div
                          style={{ width: 12, height: 12, borderRadius: 3, background: HSK_COLORS[l] || '#00bcd4' }}
                        />
                        {l}
                      </label>
                    ))}
                  </div>
                  <InlineField
                    label="Learning Pool Size"
                    title="How many characters are actively rotated. Smaller = more repetition."
                  >
                    <NumInput
                      value={meaningPoolSize}
                      min={5}
                      max={200}
                      onChange={(v) => {
                        setMeaningPoolSize(v);
                        settingsManager.updateMeaning({ learningPoolSize: v });
                      }}
                      width={50}
                    />
                  </InlineField>
                  <InlineField
                    label="Graduation Window"
                    title="Number of recent attempts used to calculate meaning proficiency."
                  >
                    <NumInput
                      value={meaningGradWindow}
                      min={10}
                      max={100}
                      onChange={(v) => {
                        setMeaningGradWindow(v);
                        settingsManager.updateMeaning({ graduationWindow: v });
                      }}
                      width={50}
                    />
                  </InlineField>
                  <SidebarLabel title="Only characters within this accuracy range appear.">
                    Proficiency (%)
                  </SidebarLabel>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>Min</span>
                    <NumInput
                      value={meaningProfMin}
                      min={0}
                      max={100}
                      onChange={(v) => {
                        const c = Math.min(v, meaningProfMax);
                        setMeaningProfMin(c);
                        settingsManager.updateMeaning({ proficiencyMin: c });
                      }}
                      width={50}
                    />
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>Max</span>
                    <NumInput
                      value={meaningProfMax}
                      min={0}
                      max={100}
                      onChange={(v) => {
                        const c = Math.max(v, meaningProfMin);
                        setMeaningProfMax(c);
                        settingsManager.updateMeaning({ proficiencyMax: c });
                      }}
                      width={50}
                    />
                  </div>
                  <InlineField label="Exercise Characters" title="Number of pairs per round. Should not exceed Learning Pool Size, or all exercises will be identical.">
                    <NumInput
                      value={meaningPairs}
                      min={3}
                      max={100}
                      onChange={(v) => {
                        setMeaningPairs(v);
                        settingsManager.updateMeaning({ exerciseCharacters: v });
                      }}
                    />
                  </InlineField>
                </SidebarSection>
              ) : level === 'basic' ? (
                <SidebarSection label="Basic Settings">
                  <InlineField label="Lesson">
                    <select
                      value={lessonId}
                      onChange={(e) => {
                        setLessonId(e.target.value);
                        settingsManager.updateBasic({ lessonId: e.target.value });
                      }}
                      style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                    >
                      {LESSONS.map((l: any) => (
                        <option key={l.id} value={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </select>
                  </InlineField>
                  <InlineField label="Fingers">
                    <select
                      value={fingerLimitation}
                      onChange={(e) => {
                        const v = e.target.value as FingerLimitationType;
                        setFingerLimitation(v);
                        settingsManager.updateBasic({ fingerLimitation: v });
                      }}
                      style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                    >
                      {[
                        FingerLimitationType.ONE_FINGER,
                        FingerLimitationType.TWO_FINGERS,
                        FingerLimitationType.THREE_FINGERS,
                        FingerLimitationType.FOUR_FINGERS,
                        FingerLimitationType.UNRESTRICTED,
                      ].map((f) => (
                        <option key={f} value={f}>
                          {getFingerLimitationLabel(f)}
                        </option>
                      ))}
                    </select>
                  </InlineField>
                  <InlineField label="Sequence Length">
                    <NumInput
                      value={sequenceLength}
                      min={5}
                      max={100}
                      onChange={(v) => {
                        setSequenceLength(v);
                        settingsManager.updateBasic({ sequenceLength: v });
                      }}
                      width={50}
                    />
                  </InlineField>
                </SidebarSection>
              ) : (
                <SidebarSection label="Intermediate Settings">
                  <SidebarLabel>HSK Levels</SidebarLabel>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {ALL_HSK_LEVELS.map((lv) => (
                      <label
                        key={lv}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 14,
                          cursor: 'pointer',
                          padding: '5px 10px',
                          background: 'rgba(255,255,255,0.05)',
                          borderRadius: 4,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={intSettings.enabledHskLevels.includes(lv)}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...intSettings.enabledHskLevels, lv].sort()
                              : intSettings.enabledHskLevels.filter((l) => l !== lv);
                            if (next.length > 0) {
                              const u = settingsManager.updateIntermediate({ enabledHskLevels: next });
                              setIntSettings({ ...u.intermediate });
                            }
                          }}
                          style={{ cursor: 'pointer' }}
                        />
                        <div style={{ width: 12, height: 12, borderRadius: 3, background: HSK_COLORS[lv] }} />
                        {lv}
                      </label>
                    ))}
                  </div>
                  <InlineField
                    label="Learning Pool Size"
                    title="How many characters are actively rotated in exercises. Smaller = more repetition, larger = more variety."
                  >
                    <NumInput
                      value={intSettings.learningPoolSize}
                      min={5}
                      max={200}
                      onChange={(v) => {
                        const u = settingsManager.updateIntermediate({ learningPoolSize: v });
                        setIntSettings({ ...u.intermediate });
                      }}
                      width={50}
                    />
                  </InlineField>
                  <InlineField
                    label="Graduation Window"
                    title="Number of recent attempts used to calculate proficiency. A window of 20 means only your last 20 tries count."
                  >
                    <NumInput
                      value={intSettings.graduationWindow}
                      min={10}
                      max={100}
                      onChange={(v) => {
                        const u = settingsManager.updateIntermediate({ graduationWindow: v });
                        setIntSettings({ ...u.intermediate });
                      }}
                      width={50}
                    />
                  </InlineField>
                  <SidebarLabel title="Only characters within this accuracy range appear in exercises. Default 0–99 skips fully mastered characters. Set 90–100 to review what you already know.">
                    Proficiency (%)
                  </SidebarLabel>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>Min</span>
                    <NumInput
                      value={intSettings.proficiencyMin}
                      min={0}
                      max={100}
                      onChange={(v) => {
                        const clamped = Math.min(v, intSettings.proficiencyMax);
                        const u = settingsManager.updateIntermediate({ proficiencyMin: clamped });
                        setIntSettings({ ...u.intermediate });
                      }}
                      width={50}
                    />
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>Max</span>
                    <NumInput
                      value={intSettings.proficiencyMax}
                      min={0}
                      max={100}
                      onChange={(v) => {
                        const clamped = Math.max(v, intSettings.proficiencyMin);
                        const u = settingsManager.updateIntermediate({ proficiencyMax: clamped });
                        setIntSettings({ ...u.intermediate });
                      }}
                      width={50}
                    />
                  </div>
                  <InlineField
                    label="Exercise Characters"
                    title="How many distinct characters are picked for each exercise."
                  >
                    <NumInput
                      value={intSettings.numCharacters}
                      min={1}
                      max={100}
                      onChange={(v) => {
                        const u = settingsManager.updateIntermediate({ numCharacters: v });
                        setIntSettings({ ...u.intermediate });
                      }}
                      width={50}
                    />
                  </InlineField>
                  <InlineField label="Char Repetitions" title="How many times each character appears in one exercise.">
                    <NumInput
                      value={intSettings.numRepetitions}
                      min={1}
                      max={100}
                      onChange={(v) => {
                        const u = settingsManager.updateIntermediate({ numRepetitions: v });
                        setIntSettings({ ...u.intermediate });
                      }}
                      width={50}
                    />
                  </InlineField>
                </SidebarSection>
              )}

              {/* Common settings */}
              {level !== 'dictionary' && (
                <SidebarSection label="Display & Audio">
                  {level === 'meaning' ? (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
                      <input
                        type="checkbox"
                        checked={audioOnSelection}
                        onChange={(e) => {
                          setAudioOnSelection(e.target.checked);
                          updateShared({ audioOnSelection: e.target.checked });
                        }}
                      />
                      Audio on selection
                    </label>
                  ) : (
                    <>
                      {level === 'intermediate' && (
                        <>
                          <SidebarLabel>Dictionary</SidebarLabel>
                          <InlineField label="Zhuyin">
                            <select
                              value={dictZhuyinMode}
                              onChange={(e) => {
                                const v = e.target.value as SubsequenceDisplayMode;
                                setDictZhuyinMode(v);
                                updateShared({ dictionaryZhuyinMode: v });
                              }}
                              style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                            >
                              <option value={SubsequenceDisplayMode.ALWAYS}>Always</option>
                              <option value={SubsequenceDisplayMode.LEARNING_ONLY}>Learning Only</option>
                              <option value={SubsequenceDisplayMode.NEVER}>Never</option>
                            </select>
                          </InlineField>
                        </>
                      )}
                      <SidebarLabel>Sequence</SidebarLabel>
                      <InlineField label="Display">
                        <select
                          value={sequenceDisplayMode}
                          onChange={(e) => {
                            const v = e.target.value as DisplayMode;
                            setSequenceDisplayMode(v);
                            updateShared({ sequenceDisplayMode: v });
                          }}
                          style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                        >
                          {Object.entries(DISPLAY_MODE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </InlineField>
                      {level === 'intermediate' && (
                        <InlineField label="Subsequence">
                          <select
                            value={subsequenceDisplayMode}
                            onChange={(e) => {
                              const v = e.target.value as SubsequenceDisplayMode;
                              setSubsequenceDisplayMode(v);
                              updateShared({ subsequenceDisplayMode: v });
                            }}
                            style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                          >
                            <option value={SubsequenceDisplayMode.ALWAYS}>Always</option>
                            <option value={SubsequenceDisplayMode.LEARNING_ONLY}>Learning Only</option>
                            <option value={SubsequenceDisplayMode.NEVER}>Never</option>
                          </select>
                        </InlineField>
                      )}
                      <SidebarLabel>Keyboard</SidebarLabel>
                      <InlineField label="Layout">
                        <select
                          value={keyboardLayout}
                          onChange={(e) => {
                            const v = e.target.value as KeyboardLayoutType;
                            setKeyboardLayout(v);
                            updateShared({ keyboardLayout: v });
                          }}
                          style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                        >
                          <option value="US_EN">🇺🇸 US English</option>
                          <option value="IT_IT">🇮🇹 Italian</option>
                          <option value="DE_DE">🇩🇪 German</option>
                        </select>
                      </InlineField>
                      <InlineField label="Display">
                        <select
                          value={keyboardDisplayMode}
                          onChange={(e) => {
                            const v = e.target.value as DisplayMode;
                            setKeyboardDisplayMode(v);
                            updateShared({ keyboardDisplayMode: v });
                          }}
                          style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                        >
                          {Object.entries(DISPLAY_MODE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </InlineField>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          cursor: 'pointer',
                          marginTop: 10,
                          fontSize: 14,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={showKeyHint}
                          onChange={(e) => setShowKeyHint(e.target.checked)}
                        />
                        Highlight next key
                      </label>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          cursor: 'pointer',
                          marginTop: 6,
                          fontSize: 14,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={enableAudio}
                          onChange={(e) => {
                            setEnableAudio(e.target.checked);
                            updateShared({ enableAudio: e.target.checked });
                          }}
                        />
                        Audio on keypress
                      </label>
                      {level === 'intermediate' && (
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            cursor: 'pointer',
                            marginTop: 6,
                            fontSize: 14,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={audioOnCompletion}
                            onChange={(e) => {
                              setAudioOnCompletion(e.target.checked);
                              updateShared({ audioOnCompletion: e.target.checked });
                            }}
                          />
                          Audio on completion
                        </label>
                      )}
                    </>
                  )}
                </SidebarSection>
              )}

              <div style={{ flex: 1 }} />
              {/* Statistics */}
              {level !== 'dictionary' && (
                <SidebarSection label="Statistics">
                  {level === 'meaning' ? (
                    <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                      {(() => {
                        void meaningStatsVersion; // trigger re-render
                        const sessAcc = meaningSession.total > 0 ? Math.round((meaningSession.correct / meaningSession.total) * 100) : 0;
                        const all = progressManager.getAllRecords();
                        const total = all.reduce((s, r) => s + r.success_count_meaning + r.fail_count_meaning, 0);
                        const correct = all.reduce((s, r) => s + r.success_count_meaning, 0);
                        const acc = total > 0 ? Math.round((correct / total) * 100) : 0;
                        return (
                          <>
                            <div>Session: {meaningSession.correct}/{meaningSession.total} ({sessAcc}%)</div>
                            <div>All Time: {correct}/{total} ({acc}%)</div>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>Session</div>
                      <div style={{ fontSize: 13, lineHeight: 1.8, marginBottom: 12 }}>
                        <div>
                          Keys: {keyScore.correct}/{keyScore.total} ({keyAccuracy}%)
                        </div>
                        {level === 'intermediate' && (
                          <div>
                            Chars: {charScore.correct}/{charScore.total} ({charAccuracy}%)
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>All Time</div>
                      <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                        {(() => {
                          const allKeys = progressManager.getAllKeyStats();
                          const totalKeys = allKeys.reduce((s, k) => s + k.success_count + k.fail_count, 0);
                          const correctKeys_ = allKeys.reduce((s, k) => s + k.success_count, 0);
                          const cumKeyAcc = totalKeys > 0 ? Math.round((correctKeys_ / totalKeys) * 100) : 0;
                          return (
                            <div>
                              Keys: {correctKeys_}/{totalKeys} ({cumKeyAcc}%)
                            </div>
                          );
                        })()}
                        {level === 'intermediate' &&
                          (() => {
                            const all = progressManager.getAllRecords();
                            const totalChars = all.reduce(
                              (s, r) => s + r.success_count_type_writing + r.fail_count_type_writing,
                              0,
                            );
                            const correctChars = all.reduce((s, r) => s + r.success_count_type_writing, 0);
                            const cumCharAcc = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 0;
                            return (
                              <div>
                                Chars: {correctChars}/{totalChars} ({cumCharAcc}%)
                              </div>
                            );
                          })()}
                      </div>
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          cursor: 'pointer',
                          marginTop: 10,
                          fontSize: 13,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={showStatistics}
                          onChange={(e) => setShowStatistics(e.target.checked)}
                        />
                        Show key heatmap
                      </label>
                    </>
                  )}
                </SidebarSection>
              )}

              {/* App Data (expandable) */}
              <div style={{ flexShrink: 0, paddingTop: 10, marginTop: 10 }}>
                <button
                  onClick={() => setAppDataOpen(!appDataOpen)}
                  style={{
                    ...pillStyle,
                    width: '100%',
                    background: 'rgba(255,255,255,0.05)',
                    color: 'rgba(255,255,255,0.7)',
                  }}
                >
                  {appDataOpen ? '▾' : '▸'} App Data
                </button>
                {appDataOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                    <button
                      onClick={async () => {
                        const records = progressManager.getAllRecords();
                        if (records.length === 0) return;
                        const json = JSON.stringify(
                          {
                            progress: records,
                            keyStats: progressManager.getAllKeyStats(),
                            settings: settingsManager.get(),
                          },
                          null,
                          2,
                        );
                        const filename = `zhuyin-progress-${new Date().toISOString().slice(0, 10)}.json`;
                        if ('showSaveFilePicker' in window) {
                          try {
                            const handle = await (window as any).showSaveFilePicker({
                              suggestedName: filename,
                              types: [{ accept: { 'application/json': ['.json'] } }],
                            });
                            const w = await handle.createWritable();
                            await w.write(json);
                            await w.close();
                            return;
                          } catch (e: any) {
                            if (e.name === 'AbortError') return;
                          }
                        }
                        const a = document.createElement('a');
                        a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
                        a.download = filename;
                        a.click();
                      }}
                      style={pillStyle}
                    >
                      Export Data
                    </button>
                    <button onClick={() => importRef.current?.click()} style={pillStyle}>
                      Import Data
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Reset all key stats?')) {
                          progressManager.resetAllKeyStats();
                        }
                      }}
                      style={{ ...pillStyle, color: '#e05555' }}
                    >
                      Reset Key Stats
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Reset character progress?')) {
                          progressManager.resetAllFromDictionary(getDictionaryEntries());
                        }
                      }}
                      style={{ ...pillStyle, color: '#e05555' }}
                    >
                      Reset Character Stats
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Reset meaning stats?')) {
                          progressManager.resetMeaningStats();
                        }
                      }}
                      style={{ ...pillStyle, color: '#e05555' }}
                    >
                      Reset Meaning Stats
                    </button>
                    <input
                      ref={importRef}
                      type="file"
                      accept=".json"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          try {
                            const parsed = JSON.parse(ev.target?.result as string);
                            const records = Array.isArray(parsed) ? parsed : parsed.progress;
                            if (!records) throw new Error('Invalid format');
                            if (parsed.settings) {
                              if (parsed.settings.basic) settingsManager.updateBasic(parsed.settings.basic);
                              if (parsed.settings.intermediate)
                                settingsManager.updateIntermediate(parsed.settings.intermediate);
                            }
                            records.forEach((r: any) =>
                              progressManager.update(r.simplified, r.traditional, r.numeric, r),
                            );
                            if (parsed.keyStats) progressManager.importKeyStats(parsed.keyStats);
                            progressManager.initializeFromDictionary(getDictionaryEntries());
                          } catch (err) {
                            alert('Failed to import: ' + (err instanceof Error ? err.message : 'invalid'));
                          }
                        };
                        reader.readAsText(file);
                        e.target.value = '';
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Main content */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: level === 'dictionary' || level === 'meaning' ? 'none' : 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            position: 'relative',
          }}
        >
          {/* Info panel (floating above) */}
          {infoChar && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 10,
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  margin: 20,
                  background: 'rgba(20,25,45,0.98)',
                  padding: 20,
                  borderRadius: 12,
                  color: '#fff',
                  maxWidth: 600,
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <InfoPanel
                  char={infoChar}
                  showTraditional={showTraditional}
                  onClose={() => setInfoChar(null)}
                  initialFormIndex={infoFormIndex}
                  hideZhuyin={
                    !shouldShowAid(
                      dictZhuyinMode,
                      (() => {
                        const r = progressManager.get(
                          infoChar.s,
                          infoChar.forms[0]?.t || infoChar.s,
                          infoChar.forms[infoFormIndex]?.n || '',
                        );
                        return r
                          ? deriveProficiency(r.recent_results_type_writing, intSettings.graduationWindow)
                          : undefined;
                      })(),
                      (() => {
                        const r = progressManager.get(
                          infoChar.s,
                          infoChar.forms[0]?.t || infoChar.s,
                          infoChar.forms[infoFormIndex]?.n || '',
                        );
                        return r ? r.success_count_type_writing + r.fail_count_type_writing : undefined;
                      })(),
                    )
                  }
                />
              </div>
            </div>
          )}

          {/* Sequence Display */}
          <div style={{ flexShrink: 0, width: '100%' }}>
            <div
              className="bg-white rounded-lg shadow-lg"
              style={{
                padding: '4px 24px 20px 24px',
                marginBottom: 8,
                maxWidth: 1000,
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {exercise.length === 0 ? (
                <p style={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', padding: '32px 0' }}>
                  {level === 'intermediate' && !dictionaryReady
                    ? 'Loading dictionary…'
                    : 'No characters match the current proficiency range. Try adjusting the min/max values.'}
                </p>
              ) : (
                <>
                  <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, textAlign: 'center', marginBottom: 12 }}>
                    {itemIndex + 1} / {exercise.length}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px',
                      justifyContent: 'center',
                      alignItems: 'center',
                      marginBottom: level === 'intermediate' ? '24px' : '0',
                    }}
                  >
                    {pageItems.map((item, i) => {
                      const isActive = i === indexInPage;
                      const isCompleted = i < indexInPage;
                      return (
                        <div
                          key={`item-${pageStart + i}`}
                          className={`character-pair ${isActive ? 'character-pair-active' : isCompleted ? 'character-pair-completed' : 'character-pair-upcoming'}`}
                          style={{
                            minWidth: `${Math.max(60, item.label.length * 40)}px`,
                            textAlign: 'center',
                            whiteSpace: 'nowrap',
                            cursor: level === 'intermediate' ? 'pointer' : undefined,
                          }}
                          onClick={
                            level === 'intermediate'
                              ? () => {
                                  const entry = lookupEntry(item.simplified || item.label);
                                  if (entry) {
                                    const fi = entry.forms.findIndex((f) => f.b === item.bopomofo);
                                    setInfoFormIndex(fi >= 0 ? fi : 0);
                                    setInfoChar(entry as unknown as DictChar);
                                  }
                                }
                              : undefined
                          }
                        >
                          {level === 'basic' ? (
                            (() => {
                              const { primary, secondary } = getDisplayText(
                                sequenceDisplayMode,
                                KEY_TO_ZHUYIN[item.expectedKeys[0]!],
                                item.expectedKeys[0]!.toUpperCase(),
                              );
                              return (
                                <>
                                  <div className="bopomofo-char font-chinese">{primary}</div>
                                  {secondary && <div className="keyboard-char font-mono">{secondary}</div>}
                                </>
                              );
                            })()
                          ) : (
                            <div className="bopomofo-char font-chinese text-2xl">{item.label}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {level === 'intermediate' && currentItem && currentItem.expectedKeys.length > 0 && (
                    <div className="border-t pt-4">
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        {currentItem.expectedKeys.map((key, i) => {
                          const isFilled = filledTiles[i];
                          const isCurrent = i === subIndex;
                          const isVisible = shouldShowSubsequence_;
                          return (
                            <div
                              key={`zhuyin-${i}`}
                              className={`character-pair ${isFilled ? 'character-pair-completed' : isCurrent ? 'character-pair-active' : 'character-pair-upcoming'}`}
                              style={{
                                backgroundColor: isFilled ? '#10b981' : 'transparent',
                                color: isFilled ? 'white' : 'inherit',
                                border: !isVisible && !isFilled ? '2px dashed #d1d5db' : undefined,
                                marginLeft: currentItem.syllableBoundaries.has(i) ? '16px' : undefined,
                              }}
                            >
                              {(isVisible || isFilled) &&
                                (() => {
                                  const zhuyin = KEY_TO_ZHUYIN[key];
                                  const { primary, secondary } = getDisplayText(
                                    sequenceDisplayMode,
                                    zhuyin,
                                    key.toUpperCase(),
                                  );
                                  return (
                                    <>
                                      <div className="bopomofo-char font-chinese">{primary}</div>
                                      {secondary && <div className="keyboard-char font-mono">{secondary}</div>}
                                    </>
                                  );
                                })()}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div style={{ flexShrink: 0, width: '100%' }}>
            {keyboardDisplayMode !== 'hidden' && (
              <Keyboard
                activeKeys={showKeyHint && currentKey ? [currentKey] : []}
                correctKeys={correctKeys}
                incorrectKeys={incorrectKeys}
                displayMode={keyboardDisplayMode}
                showStatistics={showStatistics}
                onKeyClick={handleKeyClick}
                keyboardLayout={keyboardLayout}
              />
            )}
          </div>
        </div>
        <div style={{ flex: 1, minWidth: 0, overflow: 'auto', display: level === 'meaning' ? 'flex' : 'none', position: 'relative' }}>
          {infoChar && level === 'meaning' && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 10,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
                paddingTop: 24,
                background: 'rgba(10,14,39,0.8)',
              }}
              onClick={() => setInfoChar(null)}
            >
              <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500, width: '100%', background: 'rgba(20,25,45,0.98)', padding: 20, borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}>
                <InfoPanel
                  char={infoChar}
                  showTraditional={showTraditional}
                  onClose={() => setInfoChar(null)}
                />
              </div>
            </div>
          )}
          <MeaningExercise
            showTraditional={showTraditional}
            numPairs={meaningPairs}
            enabledHskLevels={[...meaningLevels]}
            poolSize={meaningPoolSize}
            audioOnSelection={audioOnSelection}
            onProgress={(success) => {
              setMeaningStatsVersion((v) => v + 1);
              setMeaningSession((s) => ({ correct: s.correct + (success ? 1 : 0), total: s.total + 1 }));
            }}
            onInspect={(s) => {
              const entry = lookupEntry(s);
              if (entry) setInfoChar(entry as unknown as DictChar);
            }}
          />
        </div>
        {dictMounted && (
          <div
            style={{ flex: 1, minWidth: 0, position: 'relative', display: level === 'dictionary' ? 'flex' : 'none' }}
          >
            <Dictionary
              showTraditional={showTraditional}
              searchTerm={dictSearch}
              activeLevels={dictLevels}
              audioOnSelection={audioOnSelection}
            />
          </div>
        )}
      </div>
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          style={{
            position: 'absolute',
            top: 20,
            left: 20,
            background: 'rgba(20,25,45,0.95)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#fff',
            cursor: 'pointer',
            padding: '10px 12px',
            borderRadius: 12,
            fontSize: 18,
            backdropFilter: 'blur(10px)',
            zIndex: 50,
          }}
          title="Open sidebar"
        >
          ☰
        </button>
      )}
    </div>
  );
};

/* ---- Styles (matching Dictionary sidebar) ---- */

const backBtnStyle: React.CSSProperties = {
  background: '#64b5f6',
  color: '#0a0e27',
  border: 'none',
  padding: '8px 16px',
  borderRadius: 6,
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: 12,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  width: '100%',
  marginBottom: 15,
};

const sidebarStyle: React.CSSProperties = {
  width: 300,
  flexShrink: 0,
  background: 'rgba(20,25,45,0.95)',
  padding: 20,
  borderRadius: 12,
  color: '#fff',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255,255,255,0.1)',
  display: 'flex',
  flexDirection: 'column',
  maxHeight: '100%',
  overflow: 'hidden',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  border: '1px solid rgba(255,255,255,0.2)',
  background: '#1a1a2e',
  color: '#fff',
  borderRadius: 6,
  fontSize: 14,
  boxSizing: 'border-box',
};

const pillStyle: React.CSSProperties = {
  flex: 1,
  padding: '8px 12px',
  borderRadius: 6,
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600,
  fontSize: 13,
  textAlign: 'center',
};

const sectionLabelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: 10,
  fontSize: 12,
  textTransform: 'uppercase',
  letterSpacing: 1,
  color: 'rgba(255,255,255,0.6)',
  fontWeight: 600,
};

const SidebarSection: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
    <div style={sectionLabelStyle}>{label}</div>
    {children}
  </div>
);

const stepBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.1)',
  border: 'none',
  color: '#fff',
  cursor: 'pointer',
  width: 24,
  height: 24,
  borderRadius: 4,
  fontSize: 14,
  lineHeight: '24px',
  padding: 0,
};
const NumInput: React.FC<{
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  width?: number;
}> = ({ value, min, max, onChange, width = 80 }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
    <button
      style={stepBtnStyle}
      onClick={() => {
        if (value > min) onChange(value - 1);
      }}
    >
      −
    </button>
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      onChange={(e) => {
        const v = Math.max(min, Math.min(max, Number(e.target.value) || min));
        onChange(v);
      }}
      style={{ ...inputStyle, width, textAlign: 'center' }}
    />
    <button
      style={stepBtnStyle}
      onClick={() => {
        if (value < max) onChange(value + 1);
      }}
    >
      +
    </button>
  </div>
);

const InlineField: React.FC<{ label: string; title?: string; children: React.ReactNode }> = ({
  label,
  title,
  children,
}) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 8 }}>
    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', cursor: title ? 'help' : undefined }} title={title}>
      {label}
      {title && ' ⓘ'}
    </span>
    {children}
  </div>
);

const SidebarLabel: React.FC<{ children: React.ReactNode; title?: string }> = ({ children, title }) => (
  <div
    style={{
      fontSize: 12,
      color: 'rgba(255,255,255,0.5)',
      marginBottom: 4,
      marginTop: 10,
      cursor: title ? 'help' : undefined,
    }}
    title={title}
  >
    {children}
    {title && ' ⓘ'}
  </div>
);

export default ZhuyinTrainer;
