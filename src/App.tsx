import { useState, useEffect } from 'react';
import ZhuyinTrainer from './components/ZhuyinTrainer';
import ErrorBoundary from './components/ErrorBoundary';
import { progressManager } from './utils/progressManager';
import { settingsManager } from './utils/settingsManager';
import { loadDictionary } from './utils/dictionaryLoader';

function App() {
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [showTraditional, setShowTraditional] = useState(() => settingsManager.get().showTraditional);

  const toggleScript = () => {
    const next = !showTraditional;
    setShowTraditional(next);
    settingsManager.setShowTraditional(next);
  };

  useEffect(() => {
    settingsManager.load();
    setShowTraditional(settingsManager.get().showTraditional);
    Promise.all([progressManager.load(), loadDictionary()]).then(([, entries]) => {
      progressManager.initializeFromDictionary(entries);
      setProgressLoaded(true);
    });
  }, []);

  if (!progressLoaded) {
    return <div className="text-center py-12">Loading progress data...</div>;
  }

  return (
    <ErrorBoundary>
      <ZhuyinTrainer showTraditional={showTraditional} onToggleScript={toggleScript} />
    </ErrorBoundary>
  );
}

export default App;
