import React, { useState } from 'react';
import { DictChar } from '../utils/dictionaryRenderer';
import { progressManager } from '../utils/progressManager';
import { FocusSetting } from '../types/progress';

interface InfoPanelProps {
  char: DictChar;
  showTraditional: boolean;
  onClose: () => void;
  initialFormIndex?: number;
  hideZhuyin?: boolean;
}

const FocusSelect: React.FC<{ value: string; onChange: (v: FocusSetting) => void }> = ({ value, onChange }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value as FocusSetting)}
    style={{
      background: '#1a1a2e',
      color: '#fff',
      border: '1px solid rgba(255,255,255,0.2)',
      borderRadius: 6,
      padding: '4px 8px',
      fontSize: 14,
    }}
  >
    {(['default', 'in_focus', 'ignore'] as const).map((v) => (
      <option key={v} value={v} style={{ background: '#1a1a2e', color: '#fff' }}>
        {v === 'in_focus' ? 'In Focus' : v.charAt(0).toUpperCase() + v.slice(1)}
      </option>
    ))}
  </select>
);

const DimStats: React.FC<{
  simp: string;
  trad: string;
  numeric: string;
  dimension: 'type_writing' | 'meaning';
  label: string;
  onReset: () => void;
}> = ({ simp, trad, numeric, dimension, label, onReset }) => {
  const rec = progressManager.get(simp, trad, numeric);
  const focus = rec?.[`focus_${dimension}`] || 'default';
  const results = rec?.[`recent_results_${dimension}`] || [];
  const prof = results.length > 0 ? Math.round((results.filter(Boolean).length / results.length) * 100) : null;
  const total = (rec?.[`success_count_${dimension}`] || 0) + (rec?.[`fail_count_${dimension}`] || 0);

  const [, forceUpdate] = useState(0);

  const handleFocusChange = (v: FocusSetting) => {
    progressManager.update(simp, trad, numeric, { [`focus_${dimension}`]: v });
    forceUpdate((n) => n + 1);
  };

  const handleReset = () => {
    if (!confirm(`Reset ${label.toLowerCase()} stats for this form?`)) return;
    progressManager.update(simp, trad, numeric, {
      [`success_count_${dimension}`]: 0,
      [`fail_count_${dimension}`]: 0,
      [`recent_results_${dimension}`]: [],
      [`last_tested_${dimension}`]: '',
    });
    onReset();
  };

  return (
    <div>
      <label style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', display: 'block', marginBottom: 4 }}>{label}</label>
      <FocusSelect value={focus} onChange={handleFocusChange} />
      <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>
        {prof !== null ? `${prof}% (${total} attempts)` : 'No data'}
        {total > 0 && (
          <button
            onClick={handleReset}
            style={{
              display: 'inline-block',
              marginLeft: 8,
              background: 'rgba(239,68,68,0.2)',
              color: '#f87171',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 4,
              padding: '1px 6px',
              fontSize: 11,
              cursor: 'pointer',
            }}
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
};

const InfoPanel: React.FC<InfoPanelProps> = ({ char, showTraditional, onClose, initialFormIndex, hideZhuyin }) => {
  const [formIndex, setFormIndex] = useState(initialFormIndex ?? 0);
  React.useEffect(() => {
    setFormIndex(initialFormIndex ?? 0);
  }, [char, initialFormIndex]);
  const [, forceUpdate] = useState(0);
  const forms = char.forms;
  const af = forms[formIndex] || forms[0]!;
  const simp = char.s;
  const trad = af.t || simp;

  return (
    <div>
      <button onClick={onClose} style={{ float: 'right', width: 'auto', margin: 0 }}>
        ✕
      </button>
      <div style={{ display: 'flex', gap: 0 }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            paddingRight: 12,
            marginRight: 12,
            borderRight: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          {forms.map((f, idx) => {
            const label = hideZhuyin
              ? f.t || simp
              : showTraditional
                ? `${f.t || simp} (${f.b || f.n})`
                : `${f.t || simp} (${f.p || f.n})`;
            return (
              <button
                key={idx}
                onClick={() => setFormIndex(idx)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 6,
                  fontSize: 16,
                  cursor: 'pointer',
                  border: '1px solid rgba(255,255,255,0.2)',
                  textTransform: 'none' as const,
                  background: idx === formIndex ? 'rgba(100,181,246,0.3)' : 'rgba(255,255,255,0.05)',
                  color: idx === formIndex ? '#fff' : 'rgba(255,255,255,0.6)',
                  fontWeight: idx === formIndex ? 'bold' : 'normal',
                }}
              >
                {label}
              </button>
            );
          })}
          <button
            onClick={() => {
              const c = showTraditional ? trad : simp;
              const u = new SpeechSynthesisUtterance(c);
              u.lang = showTraditional ? 'zh-TW' : 'zh-CN';
              u.rate = 0.8;
              speechSynthesis.speak(u);
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 22,
              padding: '4px 0',
              marginTop: 'auto',
            }}
            title="Pronounce"
          >
            🔊
          </button>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          {showTraditional ? (
            <>
              <div style={{ fontSize: 34, marginBottom: 6 }}>
                <strong>Trad:</strong> {trad}{' '}
                {!hideZhuyin && <span style={{ color: '#9c27b0', fontSize: 22 }}>({af.b})</span>}
              </div>
              <div style={{ fontSize: 22, marginBottom: 12, opacity: 0.7 }}>
                <strong>Simpl:</strong> {simp}{' '}
                {!hideZhuyin && <span style={{ color: '#64b5f6', fontSize: 18 }}>({af.p || af.n})</span>}
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 34, marginBottom: 6 }}>
                <strong>Simpl:</strong> {simp}{' '}
                {!hideZhuyin && <span style={{ color: '#64b5f6', fontSize: 22 }}>({af.p || af.n})</span>}
              </div>
              <div style={{ fontSize: 22, marginBottom: 12, opacity: 0.7 }}>
                <strong>Trad:</strong> {trad}{' '}
                {!hideZhuyin && <span style={{ color: '#9c27b0', fontSize: 18 }}>({af.b})</span>}
              </div>
            </>
          )}
          <div className="meta">
            HSK: {char.nl || 'N/A'} | Frequency: {char.f ? char.f.toLocaleString() : 'N/A'} | Radical: {char.r || 'N/A'}
          </div>
          <ul className="meanings">
            {af.m?.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
          <div
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid rgba(255,255,255,0.1)',
              display: 'flex',
              gap: 24,
              flexWrap: 'wrap',
            }}
          >
            <DimStats
              simp={simp}
              trad={trad}
              numeric={af.n}
              dimension="type_writing"
              label="Type Writing"
              onReset={() => forceUpdate((n) => n + 1)}
            />
            <DimStats
              simp={simp}
              trad={trad}
              numeric={af.n}
              dimension="meaning"
              label="Meaning"
              onReset={() => forceUpdate((n) => n + 1)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default InfoPanel;
