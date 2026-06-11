import React from 'react';
import { KeyMapping } from '../types';
import { getKeyMapping, KeyboardLayoutType } from '../data/keyboardLayouts';
import { progressManager } from '../utils/progressManager';
import { DisplayMode, getDisplayText } from '../types/displayMode';

interface KeyboardProps {
  activeKeys?: string[];
  correctKeys?: string[];
  incorrectKeys?: string[];
  displayMode?: DisplayMode;
  showStatistics?: boolean;
  onKeyClick?: (key: string) => void;
  keyboardLayout?: KeyboardLayoutType;
}

const Keyboard: React.FC<KeyboardProps> = ({
  activeKeys = [],
  correctKeys = [],
  incorrectKeys = [],
  displayMode = 'zhuyin_symbol_key',
  showStatistics = false,
  onKeyClick,
  keyboardLayout = 'US_EN',
}) => {
  const getKeyClasses = (key: string, extraClasses?: string) => {
    const baseClasses = 'keyboard-key relative font-medium flex flex-col items-center justify-center';

    let statusClass = '';

    if (showStatistics) {
      // Color coding based on accuracy when showing statistics
      const stats = progressManager.getKeyStats(key);
      const total = stats ? stats.success_count + stats.fail_count : 0;
      const accuracy = total > 0 ? (stats!.success_count / total) * 100 : 0;
      if (total > 0) {
        if (accuracy >= 90) {
          statusClass = 'stats-excellent';
        } else if (accuracy >= 70) {
          statusClass = 'stats-good';
        } else {
          statusClass = 'stats-needs-practice';
        }
      } else {
        statusClass = 'stats-no-data';
      }
    } else {
      // Normal status coloring
      if (incorrectKeys.includes(key)) {
        statusClass = 'incorrect';
      } else if (correctKeys.includes(key)) {
        statusClass = 'correct';
      } else if (activeKeys.includes(key)) {
        statusClass = 'active';
      }
    }

    return `${baseClasses} ${statusClass} ${extraClasses || ''}`;
  };

  const getKeyMappingForLayout = (key: string): KeyMapping | undefined => {
    return getKeyMapping(key, keyboardLayout);
  };

  const renderKey = (key: string, extraClasses?: string) => {
    const mapping = getKeyMappingForLayout(key);
    const classes = `${getKeyClasses(key)} ${extraClasses || ''}`;

    return (
      <button key={key} className={classes} onClick={() => onKeyClick?.(key)} disabled={!onKeyClick}>
        {showStatistics ? (
          <>
            <span className="bopomofo-char font-chinese stats-text">
              {(() => {
                const stats = progressManager.getKeyStats(key);
                const total = stats ? stats.success_count + stats.fail_count : 0;
                if (total > 0) return `${Math.round((stats!.success_count / total) * 100)}%`;
                return 'N/A';
              })()}
            </span>
          </>
        ) : (
          <>
            {(() => {
              const keyLabel = key === ' ' ? 'Space' : key;
              const { primary, secondary } = getDisplayText(displayMode, mapping?.zhuyin, keyLabel);
              return (
                <>
                  <span className="bopomofo-char font-chinese">{primary}</span>
                  {secondary && <span className="keyboard-char">{secondary}</span>}
                </>
              );
            })()}
          </>
        )}
      </button>
    );
  };

  const renderModifierKey = (label: string, extraClasses?: string) => {
    // Use the same base classes as regular keys
    const baseClasses = 'keyboard-key relative font-medium flex flex-col items-center justify-center';
    const classes = `${baseClasses} ${extraClasses || ''}`;

    return (
      <button className={classes} disabled={true}>
        {/* Empty placeholder to match regular key structure */}
        <span className="bopomofo-char font-chinese" style={{ visibility: 'hidden' }}>
          &#8203;
        </span>
        <span className="keyboard-char">{label}</span>
      </button>
    );
  };

  // Use different keyboard layouts based on selected layout
  const getKeyboardRows = () => {
    if (keyboardLayout === 'US_EN') {
      return {
        number: ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
        top: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']'],
        home: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
        bottom: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
      };
    } else if (keyboardLayout === 'DE_DE') {
      return {
        number: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'ß'],
        top: ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'],
        home: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö'],
        bottom: ['y', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
      };
    } else {
      // IT_IT
      return {
        number: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'],
        top: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'è'],
        home: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ò'],
        bottom: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
      };
    }
  };

  const rows = getKeyboardRows();

  return (
    <div className="keyboard-container">
      {/* Number row */}
      <div className="keyboard-row keyboard-row-number">{rows.number.map((key) => renderKey(key, 'key-medium'))}</div>

      {/* Top row - slightly indented */}
      <div className="keyboard-row keyboard-row-top">
        {renderModifierKey('Tab', 'key-tab')}
        {rows.top.map((key) => renderKey(key, 'key-medium'))}
      </div>

      {/* Home row - more indented */}
      <div className="keyboard-row keyboard-row-home">
        {renderModifierKey('Caps', 'key-large')}
        {rows.home.map((key) => renderKey(key, 'key-medium'))}
        {renderModifierKey('Enter', 'key-enter')}
      </div>

      {/* Bottom row - most indented */}
      <div className="keyboard-row keyboard-row-bottom">
        {renderModifierKey('Shift', 'key-shift')}
        {rows.bottom.map((key) => renderKey(key, 'key-medium'))}
        {renderModifierKey('Shift', 'key-shift')}
      </div>

      {/* Space bar row */}
      <div className="keyboard-row" style={{ marginTop: '10px' }}>
        {renderKey(' ', 'key-spacebar')}
      </div>
    </div>
  );
};

export default Keyboard;
