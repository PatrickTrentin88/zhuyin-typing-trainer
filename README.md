# Zhuyin (Bopomofo) Typing Trainer

A browser-based application for learning Zhuyin (BoPoMoFo) keyboard input using a foreign keyboard layout. Built with React, TypeScript, Vite, and Tailwind CSS.

## 🚀 Live Demo

Try it here: https://patricktrentin88.github.io/zhuyin-typing-trainer/

## Quick Start

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`.

## Training Modes

- **Basic** — Learn individual Zhuyin characters with an on-screen keyboard. Lessons progress from home-row keys outward. Adaptive sequence generation weights keys you struggle with more heavily. Finger limitation restricts exercises to keys assigned to specific fingers.
- **Intermediate** — Practice typing Chinese characters broken into their Zhuyin components. Exercises are built from an HSK-graded dictionary with dependency resolution and round-robin character selection. See [Exercise Building Algorithm](#exercise-building-algorithm) below.
- **Dictionary** — Canvas-rendered visualization of ~12k HSK characters. Filter by HSK level, search by character or pinyin, click for detailed info panel with per-form focus controls and progress stats.
- **Advanced** — Planned, not yet implemented.

## Exercise Building Algorithm (Intermediate Mode)

### User-configurable settings

| Setting | Range | Default | Purpose |
|---------|-------|---------|---------|
| HSK Levels | 1–9 | All | Which vocabulary tiers to draw from |
| Learning Pool Size | 5–200 | 50 | Max characters in the sliding window. Smaller = more repetition, larger = more variety |
| Graduation Window | 10–100 | 20 | Number of recent attempts used to compute proficiency |
| Proficiency Range | 0–100 % | 0–99 | Only characters within this accuracy range appear. Default skips fully mastered characters |
| Exercise Characters | 1–100 | 7 | Distinct characters per exercise |
| Character Repetitions | 1–100 | 3 | Times each character appears in one exercise |

### Proficiency calculation

Proficiency is computed over the last *graduation window* entries of the `recent_results_type_writing` array (which stores up to 100 boolean results internally). A character with 0 attempts has proficiency 0%.

A character is **excluded** from exercises if its proficiency falls outside the configured min/max range.

### Character selection

**Step 1 — Priority pool.** Collect all characters the user explicitly marked `in_focus` (via the dictionary info panel) that are within the proficiency range. Multi-character words are subject to dependency resolution (see below). These characters always get picked first.

**Step 2 — Round-robin from priority pool.** Sort the priority pool by `last_tested_type_writing` ascending (never-tested first, then oldest). Take up to N characters.

**Step 3 — Fill from sliding window.** If the priority pool had fewer than N characters, walk the dictionary in HSK order and collect eligible characters (not ignored, within proficiency range) up to `learningPoolSize`. Sort by `last_tested_type_writing` ascending. Take enough to fill the remaining slots.

**Step 4 — Build exercise.** Repeat the N selected characters `numRepetitions` times, then shuffle the final list. Character *selection* is deterministic round-robin; character *order* within an exercise is random.

### Multi-character dependency resolution

Before a multi-character word (e.g. 什麼) can appear in exercises, all its single-character constituents must individually pass the proficiency threshold. For each constituent character:
- Look up all its forms in the dictionary
- If any non-ignored form has proficiency within the configured range (i.e. not yet graduated), that constituent is "blocking"
- The blocking constituent is **substituted** into the exercise instead of the word

Once all constituents graduate, the multi-character word itself enters the pool.

### Focus settings

Each character form has a `focus_type_writing` setting:
- `default` — included in the sliding window normally (primary forms default to this)
- `in_focus` — gets priority selection in step 1
- `ignore` — never appears in exercises

Non-primary forms (alternate pronunciations) default to `ignore` unless the user changes them in the dictionary.

### Pool sliding

As characters graduate (proficiency exceeds the max threshold), they drop out of the window. The next unlearned character in HSK order takes their place, naturally progressing through the vocabulary.

## Keyboard Layouts

US English, Italian, and German layouts are supported. The layout selector is shared across modes.

## Display Modes

Both the sequence display and keyboard overlay support five modes: Key only, Zhuyin symbol, Zhuyin sound (romanized), and two combined modes. Configurable per-mode.

## Data & Progress

- **Dictionary source**: `public/vocabulary/complete.json` → processed by `bin/generate_viz_data.py` → `public/vocabulary/dictionary/viz-data.json`
- **User progress**: Stored in IndexedDB (`zhuyin_trainer` database). Tracks per-character success/fail counts, recent results (last 100 attempts), focus settings, and last-tested timestamps per skill dimension (meaning / type-writing).
- **Key stats**: Per-key accuracy tracked in a separate IndexedDB object store.
- **Settings**: Persisted in localStorage (`zhuyin_trainer_settings`).
- **Export/Import**: JSON export includes both progress records and settings. Import handles old and new formats.

## Project Structure

```
zhuyin-typing-trainer/
├── bin/                    # Data pipeline scripts (Python)
├── public/
│   ├── audio/              # Zhuyin character audio files (mp3)
│   └── vocabulary/         # Dictionary data (complete.json, viz-data.json)
├── src/
│   ├── components/         # React components (ZhuyinTrainer, Dictionary, Keyboard, etc.)
│   ├── data/               # Keyboard layouts, character sets, lesson definitions
│   │   └── lessons/        # Lesson system (definitions, sequence generation, adaptive algorithms)
│   ├── hooks/              # Custom hooks (useAudio)
│   ├── types/              # TypeScript types (progress, display modes, key mappings)
│   └── utils/              # Core logic (progressManager, settingsManager, exerciseBuilder, dictionaryLoader, dictionaryRenderer)
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Build

```bash
npm run build     # TypeScript check + Vite production build
npm run preview   # Preview the production build
```

## Author

Patrick Trentin (<patrick.trentin.88@gmail.com>)
