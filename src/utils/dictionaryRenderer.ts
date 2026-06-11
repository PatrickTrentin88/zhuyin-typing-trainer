import { progressManager } from './progressManager';

const colors: Record<number, string> = {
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

export interface DictChar {
  s: string;
  nl: number;
  f: number;
  r: string;
  forms: { t: string; p: string; n: string; b: string; m: string[] }[];
  level: number;
  x: number;
  y: number;
}

interface DictData {
  chars: DictChar[];
  rels: { from: string; to: string }[];
  levelGroups: Record<number, DictChar[]>;
  levelOrder: number[];
  levelBounds: Record<number, { start: number; end: number }>;
  relMap: Map<string, string[]>;
  reverseRelMap: Map<string, string[]>;
}

export interface RendererCallbacks {
  onCharSelected: (char: DictChar | null) => void;
  onCharHovered: (char: DictChar | null) => void;
  onFocusModeChanged: (char: DictChar | null) => void;
  onStatsChanged: (visible: number, zoom: number) => void;
}

let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
let data: DictData;
let camera = { x: 0, y: 0, zoom: 1 };
let callbacks: RendererCallbacks;

// State owned by React, passed in via updateState
let selectedChar: DictChar | null = null;
let hoveredChar: DictChar | null = null;
let activeLevels = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
let searchTerm = '';
let focusMode: DictChar | null = null;
let showTraditional = false;

let resizeHandler: (() => void) | null = null;
let wheelHandler: ((e: WheelEvent) => void) | null = null;
let dataReady = false;

function profColor(p: number): string {
  if (p >= 1.0) return '#10b981';
  if (p >= 0.9) return '#84cc16';
  if (p >= 0.7) return '#fbbf24';
  if (p >= 0.5) return '#fb923c';
  return '#ef4444';
}

function stripDiacritics(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function isVisible(c: DictChar): boolean {
  if (!activeLevels.has(c.level)) return false;
  if (
    searchTerm &&
    !c.s.includes(searchTerm) &&
    !c.forms.some((f) => f.p && stripDiacritics(f.p.toLowerCase()).includes(searchTerm))
  )
    return false;
  if (focusMode) {
    if (c === focusMode) return true;
    if (data.relMap.has(focusMode.s) && data.relMap.get(focusMode.s)!.includes(c.s)) return true;
    if (data.reverseRelMap.has(focusMode.s) && data.reverseRelMap.get(focusMode.s)!.includes(c.s)) return true;
    return false;
  }
  return true;
}

function layoutCharacters(compact: boolean) {
  let yOffset = 100;
  data.levelBounds = {} as any;
  data.levelOrder.forEach((level) => {
    const chars = data.levelGroups[level] || [];
    const vis = compact ? chars.filter((c) => isVisible(c)) : chars;
    data.levelBounds[level] = { start: yOffset } as any;
    if (vis.length === 0) {
      yOffset += 80;
    } else {
      const tc = document.createElement('canvas').getContext('2d')!;
      tc.font = '22px sans-serif';
      let maxW = 0;
      vis.forEach((c) => {
        const d = showTraditional && c.forms[0] ? c.forms[0].t : c.s;
        const w = tc.measureText(d).width;
        if (w > maxW) maxW = w;
      });
      const cellW = Math.max(80, maxW + 16 + 30);
      const effectiveW = canvas.width / camera.zoom;
      const cols = Math.max(1, Math.floor((effectiveW - 40) / cellW));
      vis.forEach((c, i) => {
        c.x = (i % cols) * cellW + 20;
        c.y = yOffset + Math.floor(i / cols) * 80;
      });
      yOffset += Math.ceil(vis.length / cols) * 80 + 80;
    }
    data.levelBounds[level]!.end = yOffset - 100;
  });
}

function getCharAtPoint(sx: number, sy: number): DictChar | undefined {
  const wx = sx / camera.zoom - camera.x;
  const wy = sy / camera.zoom - camera.y;
  return data.chars.find((c) => {
    if (!isVisible(c)) return false;
    return Math.abs(c.x - wx) < 25 && Math.abs(c.y - wy) < 25;
  });
}

function render() {
  if (!dataReady) return;
  ctx.fillStyle = '#0a0e27';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(camera.x, camera.y);

  data.levelOrder.forEach((level) => {
    const y = data.levelBounds[level]!.start - 50;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1 / camera.zoom;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(5000, y);
    ctx.stroke();
    ctx.fillStyle = colors[level] || '#666';
    ctx.font = `${20 / camera.zoom}px sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`HSK ${level}`, 20, y - 5);
  });

  if (selectedChar && data.relMap.has(selectedChar.s)) {
    ctx.strokeStyle = 'rgba(100,181,246,0.3)';
    ctx.lineWidth = 2 / camera.zoom;
    data.relMap.get(selectedChar.s)!.forEach((to) => {
      const t = data.chars.find((c) => c.s === to);
      if (t && isVisible(t)) {
        ctx.beginPath();
        ctx.moveTo(selectedChar!.x, selectedChar!.y);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
      }
    });
  }

  let visibleCount = 0;
  data.chars.forEach((c) => {
    if (!isVisible(c)) return;
    visibleCount++;
    const color = colors[c.level] || '#666';
    const isSel = selectedChar === c;
    const isHov = hoveredChar === c;
    const isFoc = focusMode === c;
    const isCon = selectedChar && data.relMap.has(selectedChar.s) && data.relMap.get(selectedChar.s)!.includes(c.s);
    const display = showTraditional && c.forms[0] ? c.forms[0].t : c.s;

    ctx.fillStyle = color;
    ctx.globalAlpha = isSel || isHov || isCon || isFoc ? 1 : 0.6;
    const fs = Math.max(12, isSel ? 28 : isHov || isFoc ? 25 : 22);
    ctx.font = `${fs}px sans-serif`;
    const tw = ctx.measureText(display).width;
    const pad = 8;
    const rw = tw + pad * 2;
    const rh = fs + pad * 2;
    ctx.fillRect(c.x - rw / 2, c.y - rh / 2, rw, rh);

    if (c.forms) {
      let twProf = 0,
        twAtt = 0,
        twCnt = 0,
        mProf = 0,
        mAtt = 0,
        mCnt = 0;
      c.forms.forEach((f) => {
        const key = `${c.s}_${f.t || c.s}_${f.n}`;
        const p = progressManager.getByKey(key);
        if (p?.focus_type_writing !== 'ignore') {
          const r = p?.recent_results_type_writing || [];
          twProf += r.length > 0 ? r.filter(Boolean).length / r.length : 0;
          twAtt += (p?.success_count_type_writing || 0) + (p?.fail_count_type_writing || 0);
          twCnt++;
        }
        if (p?.focus_meaning !== 'ignore') {
          const r = p?.recent_results_meaning || [];
          mProf += r.length > 0 ? r.filter(Boolean).length / r.length : 0;
          mAtt += (p?.success_count_meaning || 0) + (p?.fail_count_meaning || 0);
          mCnt++;
        }
      });
      const bw = 4,
        bg = 1;
      let bx = c.x + rw / 2 + 3;
      const bb = c.y + rh / 2;
      const drawBar = (x: number, fill: number, col: string, empty: string) => {
        const h = fill * rh;
        ctx.fillStyle = col;
        ctx.fillRect(x, bb - h, bw, h);
        ctx.fillStyle = empty;
        ctx.fillRect(x, bb - rh, bw, rh - h);
      };
      if (twCnt > 0) {
        drawBar(bx, Math.min(twAtt / twCnt / 100, 1), '#60a5fa', 'rgba(96,165,250,0.15)');
        bx += bw + bg;
        const p = twProf / twCnt;
        drawBar(bx, p, profColor(p), 'rgba(255,255,255,0.08)');
        bx += bw + bg;
      }
      if (mCnt > 0) {
        bx += 1;
        drawBar(bx, Math.min(mAtt / mCnt / 100, 1), '#a78bfa', 'rgba(167,139,250,0.15)');
        bx += bw + bg;
        const p = mProf / mCnt;
        drawBar(bx, p, profColor(p), 'rgba(255,255,255,0.08)');
      }
    }

    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(display, c.x, c.y);
    ctx.globalAlpha = 1;
  });

  ctx.restore();
  callbacks.onStatsChanged(visibleCount, Math.round(camera.zoom * 100));
}

function setupInteractions() {
  let dragging = false,
    lastY = 0;

  canvas.onmousedown = (e) => {
    const char = getCharAtPoint(e.offsetX, e.offsetY);
    if (char) {
      if (e.ctrlKey || e.metaKey) {
        const oldY = char.y;
        const wasFocus = focusMode !== null;
        focusMode = focusMode === char ? null : char;
        selectedChar = focusMode;
        layoutCharacters(focusMode !== null || !!searchTerm);
        if (focusMode && wasFocus) camera.y += oldY - char.y;
        callbacks.onFocusModeChanged(focusMode);
        callbacks.onCharSelected(selectedChar);
        render();
      } else {
        if (!focusMode) selectedChar = char;
        callbacks.onCharSelected(char);
        render();
      }
    } else {
      dragging = true;
      lastY = e.offsetY;
    }
  };

  canvas.onmousemove = (e) => {
    if (dragging) {
      camera.y += (e.offsetY - lastY) / camera.zoom;
      lastY = e.offsetY;
      render();
    } else {
      const char = getCharAtPoint(e.offsetX, e.offsetY);
      if (char !== hoveredChar) {
        hoveredChar = char ?? null;
        callbacks.onCharHovered(hoveredChar);
        render();
      }
    }
  };

  canvas.onmouseup = () => {
    dragging = false;
  };
  canvas.onmouseleave = () => {
    dragging = false;
    hoveredChar = null;
    render();
  };

  wheelHandler = (e: WheelEvent) => {
    e.preventDefault();
    const f = e.deltaY > 0 ? 0.9 : 1.1;
    const wy = e.offsetY / camera.zoom - camera.y;
    camera.zoom = Math.max(0.3, Math.min(3, camera.zoom * f));
    camera.y = e.offsetY / camera.zoom - wy;
    camera.x = 0;
    layoutCharacters(!!searchTerm || !!focusMode);
    render();
  };
  canvas.addEventListener('wheel', wheelHandler, { passive: false });

  resizeHandler = () => {
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    if (w === 0 || h === 0) return;
    canvas.width = w;
    canvas.height = h;
    camera.x = 0;
    layoutCharacters(!!searchTerm || !!focusMode);
    render();
  };
  window.addEventListener('resize', resizeHandler);
}

function processData() {
  const levelGroups: Record<number, DictChar[]> = {};
  data.chars.forEach((c) => {
    const level = c.nl;
    if (!level) return;
    if (!levelGroups[level]) levelGroups[level] = [];
    levelGroups[level].push(c);
    c.level = level;
  });
  data.chars = data.chars.filter((c) => c.nl);
  data.levelGroups = levelGroups;
  data.levelOrder = Object.keys(levelGroups)
    .map(Number)
    .sort((a, b) => a - b);
  layoutCharacters(false);

  const relMap = new Map<string, string[]>();
  const reverseRelMap = new Map<string, string[]>();
  data.rels.forEach((r) => {
    if (!relMap.has(r.from)) relMap.set(r.from, []);
    relMap.get(r.from)!.push(r.to);
    if (!reverseRelMap.has(r.to)) reverseRelMap.set(r.to, []);
    reverseRelMap.get(r.to)!.push(r.from);
  });
  data.relMap = relMap;
  data.reverseRelMap = reverseRelMap;
}

export function updateState(state: {
  activeLevels: Set<number>;
  searchTerm: string;
  showTraditional: boolean;
  selectedChar: DictChar | null;
}) {
  const needRelayout =
    searchTerm !== state.searchTerm ||
    activeLevels.size !== state.activeLevels.size ||
    ![...state.activeLevels].every((l) => activeLevels.has(l));
  activeLevels = state.activeLevels;
  searchTerm = state.searchTerm;
  showTraditional = state.showTraditional;
  selectedChar = state.selectedChar;
  if (needRelayout && dataReady) layoutCharacters(!!searchTerm || focusMode !== null || activeLevels.size < 9);
  if (dataReady) render();
}

export function init(canvasEl: HTMLCanvasElement, cbs: RendererCallbacks): void {
  canvas = canvasEl;
  ctx = canvas.getContext('2d')!;
  callbacks = cbs;
  canvas.width = canvas.offsetWidth || 800;
  canvas.height = canvas.offsetHeight || 600;
  camera = { x: 0, y: 0, zoom: 1 };
  activeLevels = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  searchTerm = '';
  focusMode = null;
  showTraditional = false;
  selectedChar = null;
  hoveredChar = null;
  dataReady = false;

  fetch(`${import.meta.env.BASE_URL}vocabulary/dictionary/viz-data.json`)
    .then((r) => r.json())
    .then((d) => {
      data = d;
      processData();
      dataReady = true;
      camera = { x: 0, y: 0, zoom: 1 };
      // Re-read actual canvas size now that layout is settled
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      if (w > 0 && h > 0) {
        canvas.width = w;
        canvas.height = h;
      }
      layoutCharacters(false);
      callbacks.onStatsChanged(data.chars.length, 100);
      render();
    });

  setupInteractions();
}

export function resize(): void {
  if (resizeHandler) resizeHandler();
}

export function destroy(): void {
  if (wheelHandler) canvas.removeEventListener('wheel', wheelHandler);
  if (resizeHandler) window.removeEventListener('resize', resizeHandler);
  canvas.onmousedown = null;
  canvas.onmousemove = null;
  canvas.onmouseup = null;
  canvas.onmouseleave = null;
  wheelHandler = null;
  resizeHandler = null;
  dataReady = false;
}
