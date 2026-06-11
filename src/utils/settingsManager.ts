import { KeyboardLayoutType } from '../data/keyboardLayouts';
import { FingerLimitationType } from '../types';
import { DisplayMode } from '../types/displayMode';

interface BasicModeSettings {
  lessonId: string;
  fingerLimitation: FingerLimitationType;
  sequenceLength: number;
}

export interface IntermediateModeSettings {
  numCharacters: number;
  numRepetitions: number;
  enabledHskLevels: number[];
  learningPoolSize: number;
  proficiencyMin: number;
  proficiencyMax: number;
  graduationWindow: number;
}

export interface MeaningModeSettings {
  enabledHskLevels: number[];
  learningPoolSize: number;
  graduationWindow: number;
  proficiencyMin: number;
  proficiencyMax: number;
  exerciseCharacters: number;
}

interface AppSettings {
  // Shared across modes
  keyboardLayout: KeyboardLayoutType;
  showTraditional: boolean;
  sequenceDisplayMode: DisplayMode;
  keyboardDisplayMode: DisplayMode;
  enableAudio: boolean;
  audioOnCompletion: boolean;
  audioOnSelection: boolean;
  exerciseMode: string;
  subsequenceDisplayMode: string;
  dictionaryZhuyinMode: string;
  infoPanelOpen: boolean;
  // Mode-specific
  basic: BasicModeSettings;
  intermediate: IntermediateModeSettings;
  meaning: MeaningModeSettings;
}

const STORAGE_KEY = 'zhuyin_trainer_settings';
const ALL_HSK_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const DEFAULTS: AppSettings = {
  keyboardLayout: 'US_EN',
  showTraditional: false,
  sequenceDisplayMode: 'zhuyin_symbol_key',
  keyboardDisplayMode: 'zhuyin_symbol_key',
  enableAudio: true,
  audioOnCompletion: false,
  audioOnSelection: false,
  exerciseMode: 'basic',
  subsequenceDisplayMode: 'learning_only',
  dictionaryZhuyinMode: 'learning_only',
  infoPanelOpen: false,
  basic: {
    lessonId: 'home-row-left',
    fingerLimitation: FingerLimitationType.UNRESTRICTED,
    sequenceLength: 15,
  },
  intermediate: {
    numCharacters: 7,
    numRepetitions: 3,
    enabledHskLevels: ALL_HSK_LEVELS,
    learningPoolSize: 50,
    proficiencyMin: 0,
    proficiencyMax: 99,
    graduationWindow: 20,
  },
  meaning: {
    enabledHskLevels: ALL_HSK_LEVELS,
    learningPoolSize: 20,
    graduationWindow: 20,
    proficiencyMin: 0,
    proficiencyMax: 99,
    exerciseCharacters: 6,
  },
};

class SettingsManager {
  private settings: AppSettings = JSON.parse(JSON.stringify(DEFAULTS));

  load(): AppSettings {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.settings = {
          keyboardLayout:
            parsed.keyboardLayout ??
            parsed.basic?.keyboardLayout ??
            parsed.intermediate?.keyboardLayout ??
            DEFAULTS.keyboardLayout,
          showTraditional: parsed.showTraditional ?? DEFAULTS.showTraditional,
          sequenceDisplayMode: parsed.sequenceDisplayMode ?? DEFAULTS.sequenceDisplayMode,
          keyboardDisplayMode: parsed.keyboardDisplayMode ?? DEFAULTS.keyboardDisplayMode,
          enableAudio: parsed.enableAudio ?? DEFAULTS.enableAudio,
          audioOnCompletion: parsed.audioOnCompletion ?? DEFAULTS.audioOnCompletion,
          audioOnSelection: parsed.audioOnSelection ?? DEFAULTS.audioOnSelection,
          exerciseMode: parsed.exerciseMode ?? DEFAULTS.exerciseMode,
          subsequenceDisplayMode: parsed.subsequenceDisplayMode ?? DEFAULTS.subsequenceDisplayMode,
          dictionaryZhuyinMode: parsed.dictionaryZhuyinMode ?? DEFAULTS.dictionaryZhuyinMode,
          infoPanelOpen: parsed.infoPanelOpen ?? DEFAULTS.infoPanelOpen,
          basic: { ...DEFAULTS.basic, ...parsed.basic },
          intermediate: { ...DEFAULTS.intermediate, ...parsed.intermediate },
          meaning: { ...DEFAULTS.meaning, ...parsed.meaning },
        };
        // Clean migrated fields from nested objects
        delete (this.settings.basic as any).keyboardLayout;
        delete (this.settings.intermediate as any).keyboardLayout;
        // Old flat format migration
        if (parsed.numCharacters !== undefined && !parsed.intermediate) {
          this.settings.intermediate = {
            ...DEFAULTS.intermediate,
            numCharacters: parsed.numCharacters,
            numRepetitions: parsed.numRepetitions ?? DEFAULTS.intermediate.numRepetitions,
            enabledHskLevels: parsed.enabledHskLevels ?? DEFAULTS.intermediate.enabledHskLevels,
          };
        }
        this.save();
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
    return this.settings;
  }

  get(): AppSettings {
    return this.settings;
  }

  updateShared(
    changes: Partial<
      Pick<
        AppSettings,
        | 'keyboardLayout'
        | 'showTraditional'
        | 'sequenceDisplayMode'
        | 'keyboardDisplayMode'
        | 'enableAudio'
        | 'audioOnCompletion'
        | 'audioOnSelection'
        | 'exerciseMode'
        | 'subsequenceDisplayMode'
        | 'dictionaryZhuyinMode'
        | 'infoPanelOpen'
      >
    >,
  ): AppSettings {
    Object.assign(this.settings, changes);
    this.save();
    return this.settings;
  }

  updateBasic(changes: Partial<BasicModeSettings>): AppSettings {
    this.settings.basic = { ...this.settings.basic, ...changes };
    this.save();
    return this.settings;
  }

  updateIntermediate(changes: Partial<IntermediateModeSettings>): AppSettings {
    this.settings.intermediate = { ...this.settings.intermediate, ...changes };
    this.save();
    return this.settings;
  }

  updateMeaning(changes: Partial<MeaningModeSettings>): AppSettings {
    this.settings.meaning = { ...this.settings.meaning, ...changes };
    this.save();
    return this.settings;
  }

  setShowTraditional(value: boolean): AppSettings {
    this.settings.showTraditional = value;
    this.save();
    return this.settings;
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }
}

export const settingsManager = new SettingsManager();
