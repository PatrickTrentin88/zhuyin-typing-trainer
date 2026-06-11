# Zhuyin Trainer — Requirements

## Overview

A visual Zhuyin (BoPoMoFo) learning application that provides an intuitive, responsive experience for learning Chinese phonetic input on foreign keyboards.

## Core Features

### Visual Keyboard Interface
- On-screen keyboard showing physical layout with Zhuyin overlay
- Configurable keyboard layouts (US, Italian, German)
- Real-time key highlighting for the next expected key
- Color-coded feedback (correct / incorrect keystrokes)

### Progressive Learning System
- **Basic**: Individual Zhuyin character training with finger-position lessons
- **Intermediate**: Chinese character → Zhuyin breakdown, HSK-graded exercises with dependency resolution
- **Advanced** (planned): Direct Chinese input with optional hints

### Audio Feedback
- Per-key Zhuyin pronunciation on keypress
- Toggleable per session

### Performance Tracking
- Per-key accuracy (session + cumulative)
- Per-character accuracy with recent-results window
- Focus system (default / in_focus / ignore) per character form and skill dimension
- Hold-to-peek keyboard heatmap
- Export / import / reset

### Dictionary Visualization
- Canvas-rendered grid of ~12k HSK characters
- Filter by HSK level, search by character or pinyin
- Info panel with per-form stats, focus controls, and reset

## User Interface
- Clean, responsive layout (Tailwind CSS)
- Five display modes for sequence and keyboard (key, symbol, sound, combined)
- Simplified / Traditional toggle (global, persisted)

## Non-Functional Requirements

### Usability
- New users productive within minutes (welcome screen explains modes)
- Customizable settings persisted across sessions

### Reliability
- Graceful handling of missing audio or dictionary data
- IndexedDB for durable progress storage with localStorage migration fallback

### Maintainability
- Modular architecture: components, hooks, services, data layers
- Strict TypeScript throughout
