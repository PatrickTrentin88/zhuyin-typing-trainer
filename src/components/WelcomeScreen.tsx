import { useRef } from 'react';
import { progressManager } from '@/utils/progressManager';
import { settingsManager } from '@/utils/settingsManager';
import { getDictionaryEntries } from '@/utils/dictionaryLoader';

type AppMode = 'welcome' | 'trainer' | 'advanced' | 'dictionary';

interface WelcomeScreenProps {
  onModeSelect: (mode: AppMode) => void;
  showTraditional: boolean;
  onToggleScript: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onModeSelect, showTraditional, onToggleScript }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const records = progressManager.getAllRecords();
    if (records.length === 0) {
      alert('No progress data to export.');
      return;
    }
    const exportData = {
      progress: records,
      keyStats: progressManager.getAllKeyStats(),
      settings: settingsManager.get(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zhuyin-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        // Support both old format (plain array) and new format ({ progress, settings })
        let records: any[];
        if (Array.isArray(parsed)) {
          records = parsed;
        } else if (parsed.progress && Array.isArray(parsed.progress)) {
          records = parsed.progress;
          if (parsed.settings) {
            if (parsed.settings.basic) settingsManager.updateBasic(parsed.settings.basic);
            if (parsed.settings.intermediate) settingsManager.updateIntermediate(parsed.settings.intermediate);
            const { keyboardLayout, showTraditional, sequenceDisplayMode, keyboardDisplayMode, enableAudio } =
              parsed.settings;
            settingsManager.updateShared({
              keyboardLayout,
              showTraditional,
              sequenceDisplayMode,
              keyboardDisplayMode,
              enableAudio,
            });
          }
        } else {
          throw new Error('Invalid format');
        }
        // Load records into progressManager (which writes to IndexedDB)
        records.forEach((r: any) => {
          progressManager.update(r.simplified, r.traditional, r.numeric, r);
        });
        if (parsed.keyStats && Array.isArray(parsed.keyStats)) {
          progressManager.importKeyStats(parsed.keyStats);
        }
        progressManager.initializeFromDictionary(getDictionaryEntries());
        alert('Restored settings and progress from file.');
      } catch (err) {
        alert('Failed to import: ' + (err instanceof Error ? err.message : 'invalid file format.'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetCharStats = () => {
    if (!confirm('Reset character progress? Focus settings will be preserved.')) return;
    progressManager.resetAllFromDictionary(getDictionaryEntries());
    alert('Character progress has been reset.');
  };

  const handleResetKeyStats = () => {
    if (!confirm('Reset all key stats?')) return;
    progressManager.resetAllKeyStats();
    alert('Key stats have been reset.');
  };

  return (
    <main className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <h2 className="text-2xl font-semibold mb-4">Getting Started</h2>
        <p className="text-gray-700 mb-6">
          Welcome to the modern Zhuyin trainer! This application will help you learn Zhuyin typing with visual keyboard
          feedback and progressive difficulty levels.
        </p>
        <div className="space-y-4">
          <button
            onClick={() => onModeSelect('trainer')}
            className="w-full p-4 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors text-left"
          >
            <h3 className="font-medium text-indigo-900">Zhuyin Typing Trainer</h3>
            <p className="text-indigo-700">Learn Zhuyin typing with basic and intermediate exercises</p>
          </button>
          <button
            onClick={() => onModeSelect('advanced')}
            className="w-full p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors text-left"
            disabled
          >
            <h3 className="font-medium text-purple-900">Advanced Mode</h3>
            <p className="text-purple-700">Direct input with optional visual hints (Coming Soon)</p>
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Settings</h3>
          <div className="flex gap-2 mb-6">
            <button
              onClick={onToggleScript}
              className="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              {showTraditional ? '繁 Traditional' : '简 Simplified'}
            </button>
          </div>
          <h3 className="text-sm font-medium text-gray-500 mb-3">App Data</h3>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={handleExport}
              className="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Export Data
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-sm bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Import Data
            </button>
            <button
              onClick={handleResetKeyStats}
              className="px-4 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
            >
              Reset Key Stats
            </button>
            <button
              onClick={handleResetCharStats}
              className="px-4 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
            >
              Reset Character Stats
            </button>
            <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
          </div>
        </div>
      </div>
    </main>
  );
};

export default WelcomeScreen;
