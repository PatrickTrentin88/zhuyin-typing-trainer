import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getDictionaryEntries, DictionaryEntry, DictionaryForm } from '../utils/dictionaryLoader';
import { progressManager } from '../utils/progressManager';
import { deriveProficiency, pushResult } from '../types/progress';

interface MeaningItem {
  simplified: string;
  traditional: string;
  numeric: string;
  bopomofo: string;
  meanings: string[];
  hsk: number;
}

interface Props {
  showTraditional: boolean;
  numPairs: number;
  enabledHskLevels: number[];
  poolSize: number;
  audioOnSelection: boolean;
  onProgress?: (success: boolean) => void;
  onInspect?: (simplified: string) => void;
}

type TileKind = 'char' | 'meaning';
interface Tile {
  id: number;
  kind: TileKind;
  item: MeaningItem;
  matched: boolean;
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function buildPool(enabledHskLevels: number[], numPairs: number, poolSize: number): MeaningItem[] {
  const entries = getDictionaryEntries();
  const levelSet = new Set(enabledHskLevels);
  const pool = entries.filter((e) => e.nl !== null && levelSet.has(e.nl));

  // Build a sliding window of poolSize characters (dictionary order = HSK order)
  const window: MeaningItem[] = [];
  const seen = new Set<string>();

  for (const entry of pool) {
    if (window.length >= poolSize) break;
    if (seen.has(entry.s)) continue;
    const form = pickForm(entry);
    if (!form || form.m.length === 0) continue;

    const rec = progressManager.get(entry.s, form.t, form.n);
    const focus = rec?.focus_meaning ?? 'default';
    if (focus === 'ignore') continue;

    seen.add(entry.s);
    window.push({ simplified: entry.s, traditional: form.t, numeric: form.n, bopomofo: form.b, meanings: form.m, hsk: entry.nl! });
  }

  // From the window, pick numPairs sorted by lowest proficiency, then shuffle
  const scored = window.map((item) => {
    const rec = progressManager.get(item.simplified, item.traditional, item.numeric);
    const focus = rec?.focus_meaning ?? 'default';
    const results = rec?.recent_results_meaning || [];
    const prof = deriveProficiency(results, 20);
    return { item, score: focus === 'in_focus' ? -1000 : prof };
  });
  scored.sort((a, b) => a.score - b.score);
  const candidates = scored.slice(0, Math.min(numPairs, window.length));
  shuffle(candidates);
  return candidates.map((s) => s.item);
}

function pickForm(entry: DictionaryEntry): DictionaryForm | undefined {
  return entry.forms.find((f) => f.m.length > 0 && f.p && f.p[0] !== f.p[0]?.toUpperCase()) ?? entry.forms[0];
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i]!, arr[j]!] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function buildTiles(items: MeaningItem[]): Tile[] {
  let id = 0;
  const tiles: Tile[] = [];
  for (const item of items) {
    tiles.push({ id: id++, kind: 'char', item, matched: false });
    tiles.push({ id: id++, kind: 'meaning', item, matched: false });
  }
  shuffle(tiles);
  return tiles;
}

const MeaningExercise: React.FC<Props> = ({
  showTraditional,
  numPairs,
  enabledHskLevels,
  poolSize,
  audioOnSelection,
  onProgress,
  onInspect,
}) => {
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [flash, setFlash] = useState<{ ids: number[]; success: boolean } | null>(null);
  const [meaningFilter, setMeaningFilter] = useState('');

  const startRound = useCallback(() => {
    const items = buildPool(enabledHskLevels, numPairs, poolSize);
    setTiles(buildTiles(items));
    setSelected(null);
    setFlash(null);
  }, [enabledHskLevels, numPairs]);

  // Restart when settings actually change (stabilize array identity)
  const levelsKey = enabledHskLevels.slice().sort().join(',');
  const prevSettings = useRef('');
  useEffect(() => {
    const key = `${levelsKey}|${numPairs}`;
    if (prevSettings.current === key) return;
    prevSettings.current = key;
    startRound();
  }, [levelsKey, numPairs, startRound]);

  const allMatched = useMemo(() => tiles.length > 0 && tiles.every((t) => t.matched), [tiles]);

  useEffect(() => {
    if (allMatched) {
      const t = setTimeout(startRound, 800);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [allMatched, startRound]);

  const handleClick = (tile: Tile, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      onInspect?.(tile.item.simplified);
      return;
    }
    if (tile.matched) return;
    if (flash) return; // animation in progress

    // Deselect if clicking same tile
    if (selected?.id === tile.id) {
      setSelected(null);
      return;
    }

    // Speak character on selection
    if (tile.kind === 'char' && audioOnSelection) {
      const text = showTraditional ? tile.item.traditional : tile.item.simplified;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = showTraditional ? 'zh-TW' : 'zh-CN';
      u.rate = 0.8;
      speechSynthesis.speak(u);
    }

    if (!selected) {
      setSelected(tile);
      return;
    }

    // Must select one char + one meaning
    if (selected.kind === tile.kind) {
      setSelected(tile);
      return;
    }

    // Check match
    const isMatch = selected.item === tile.item;
    const item = tile.kind === 'char' ? tile.item : selected.item;

    if (isMatch) {
      setTiles((prev) => prev.map((t) => (t.item === item ? { ...t, matched: true } : t)));
      setFlash({ ids: [selected.id, tile.id], success: true });
      recordResult(item, true);
    } else {
      setFlash({ ids: [selected.id, tile.id], success: false });
      recordResult(item, false);
      // Also record failure for the other item
      const otherItem = selected.kind === 'char' ? selected.item : tile.item;
      if (otherItem !== item) recordResult(otherItem, false);
    }

    setSelected(null);
    setMeaningFilter('');
    setTimeout(() => setFlash(null), 600);
  };

  const recordResult = (item: MeaningItem, success: boolean) => {
    const rec = progressManager.get(item.simplified, item.traditional, item.numeric);
    const results = pushResult(rec?.recent_results_meaning || [], success);
    progressManager.update(item.simplified, item.traditional, item.numeric, {
      recent_results_meaning: results,
      [`${success ? 'success' : 'fail'}_count_meaning`]:
        (rec?.[`${success ? 'success' : 'fail'}_count_meaning`] || 0) + 1,
      last_tested_meaning: new Date().toISOString(),
    });
    onProgress?.(success);
  };

  const HSK_COLORS: Record<number, string> = {
    1: '#e91e63', 2: '#f44336', 3: '#ff9800', 4: '#ffc107',
    5: '#8bc34a', 6: '#4caf50', 7: '#00bcd4', 8: '#00bcd4', 9: '#00bcd4',
  };

  const tileStyle = (tile: Tile): React.CSSProperties => {
    const isSelected = selected?.id === tile.id;
    const isFlashing = flash?.ids.includes(tile.id);
    const hskColor = tile.kind === 'char' ? (HSK_COLORS[tile.item.hsk] || '#00bcd4') : null;
    let bg = tile.kind === 'char'
      ? `rgba(${hexToRgb(hskColor!)}, 0.15)`
      : 'rgba(25,50,60,0.9)';
    let border = tile.kind === 'char'
      ? `1px solid rgba(${hexToRgb(hskColor!)}, 0.4)`
      : '1px solid rgba(80,200,180,0.2)';

    if (tile.matched) {
      bg = tile.kind === 'char'
        ? `rgba(${hexToRgb(hskColor!)}, 0.06)`
        : 'rgba(25,50,60,0.4)';
      border = tile.kind === 'char'
        ? `1px solid rgba(${hexToRgb(hskColor!)}, 0.1)`
        : '1px solid rgba(80,200,180,0.1)';
    } else if (isFlashing && flash) {
      bg = flash.success ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)';
      border = flash.success ? '1px solid rgba(34,197,94,0.6)' : '1px solid rgba(239,68,68,0.6)';
    } else if (isSelected) {
      bg = 'rgba(100,181,246,0.2)';
      border = '1px solid rgba(100,181,246,0.6)';
    }

    return {
      background: bg,
      border,
      borderRadius: 10,
      padding: '10px 12px',
      cursor: tile.matched ? 'default' : 'pointer',
      transition: 'all 0.15s',
      opacity: tile.matched ? 0.5 : 1,
      position: 'relative',
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: tile.kind === 'char' ? 'center' : 'flex-start',
    };
  };

  const renderTile = (tile: Tile) => (
    <div key={tile.id} style={{ position: 'relative', width: tile.kind === 'meaning' ? 400 : undefined }}>
      <div style={tileStyle(tile)} onClick={(e) => handleClick(tile, e)}>
        {tile.kind === 'char' ? (
          <>
            <span style={{ fontSize: 36, lineHeight: 1.2 }}>
              {showTraditional ? tile.item.traditional : tile.item.simplified}
            </span>
            <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 6 }}>
              {showTraditional ? tile.item.bopomofo : tile.item.numeric}
            </span>
          </>
        ) : (
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            {tile.item.meanings.map((m, i) => (
              <div key={i}>• {m}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const charTiles = tiles.filter((t) => t.kind === 'char');
  const meaningTiles = tiles.filter((t) => t.kind === 'meaning');

  return (
    <div
      style={{
        padding: 24,
        flex: 1,
        minHeight: 0,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        color: '#fff',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          gap: 16,
          flex: 1,
          minHeight: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flexWrap: 'wrap',
            gap: 10,
            justifyContent: 'center',
            alignContent: 'flex-start',
            flexShrink: 0,
            maxHeight: '100%',
          }}
        >
          {charTiles.map((tile) => renderTile(tile))}
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            minHeight: 0,
          }}
        >
          <input
            type="text"
            placeholder="Filter meanings..."
            value={meaningFilter}
            onChange={(e) => setMeaningFilter(e.target.value)}
            style={{
              width: '100%',
              padding: 8,
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.05)',
              color: '#fff',
              borderRadius: 6,
              fontSize: 13,
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          />
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              flexWrap: 'wrap',
              gap: 10,
              alignContent: 'flex-start',
              justifyContent: 'center',
              maxHeight: '100%',
              overflow: 'hidden',
            }}
          >
            {meaningTiles
              .filter(
                (t) =>
                  !meaningFilter ||
                  t.item.meanings.some((m) => m.toLowerCase().includes(meaningFilter.toLowerCase())),
              )
              .map((tile) => renderTile(tile))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MeaningExercise;
