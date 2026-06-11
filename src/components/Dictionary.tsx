import { useEffect, useRef, useState, useCallback } from 'react';
import { init, destroy, updateState, resize, DictChar, RendererCallbacks } from '../utils/dictionaryRenderer';
import InfoPanel from './InfoPanel';

interface DictionaryProps {
  showTraditional: boolean;
  searchTerm: string;
  activeLevels: Set<number>;
  audioOnSelection: boolean;
}

const Dictionary: React.FC<DictionaryProps> = ({ showTraditional, searchTerm, activeLevels, audioOnSelection }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedChar, setSelectedChar] = useState<DictChar | null>(null);

  const handleCharSelected = useCallback(
    (c: DictChar | null) => {
      setSelectedChar(c);
      if (c && audioOnSelection) {
        const text = showTraditional ? (c.forms[0]?.t ?? c.s) : c.s;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = showTraditional ? 'zh-TW' : 'zh-CN';
        u.rate = 0.8;
        speechSynthesis.speak(u);
      }
    },
    [audioOnSelection, showTraditional],
  );

  const callbacksRef = useRef<RendererCallbacks>({
    onCharSelected: (c) => setSelectedChar(c),
    onCharHovered: () => {},
    onFocusModeChanged: () => {},
    onStatsChanged: () => {},
  });

  useEffect(() => {
    callbacksRef.current.onCharSelected = handleCharSelected;
  }, [handleCharSelected]);

  useEffect(() => {
    if (!canvasRef.current) return;
    init(canvasRef.current, callbacksRef.current);
    requestAnimationFrame(() => resize());
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvasRef.current);
    return () => {
      ro.disconnect();
      destroy();
    };
  }, []);

  useEffect(() => {
    updateState({ activeLevels, searchTerm, showTraditional, selectedChar });
  }, [activeLevels, searchTerm, showTraditional, selectedChar]);

  return (
    <div style={{ flex: 1, position: 'relative', background: '#0a0e27', overflow: 'hidden' }}>
      <canvas ref={canvasRef} style={{ display: 'block', cursor: 'grab', width: '100%', height: '100%' }} />
      {selectedChar && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(20,25,45,0.95)',
            padding: 16,
            borderRadius: 12,
            color: '#fff',
            maxWidth: 600,
            maxHeight: '60vh',
            overflowY: 'auto',
            overflowX: 'hidden',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255,255,255,0.1)',
            zIndex: 10,
          }}
        >
          <InfoPanel char={selectedChar} showTraditional={showTraditional} onClose={() => setSelectedChar(null)} />
        </div>
      )}
    </div>
  );
};

export default Dictionary;
