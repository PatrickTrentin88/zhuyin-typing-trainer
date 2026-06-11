#!/usr/bin/env python3
"""Generate viz-data.json from complete.json.

Produces a compact dictionary file for the web app with:
- Shortened field names for smaller file size
- HSK levels parsed to integers (new/old)
- Forms sorted: normal first, "variant" meanings second, capitalized pinyin last
- Character relationships (rels) derived from multi-character entries
"""

import json
import sys
import os

def parse_level(levels, prefix):
    """Extract numeric level for a given prefix (e.g. 'new-1' -> 1)."""
    for l in levels:
        if l.startswith(prefix + '-'):
            return int(l.split('-')[1])
    return None

def form_sort_key(form):
    """Sort forms: normal=0, variant=1, capitalized pinyin=2."""
    pinyin = form['transcriptions'].get('pinyin', '')
    meanings = form.get('meanings', [])

    is_capitalized = bool(pinyin) and pinyin[0].isupper()
    is_variant = any('variant' in m.lower() for m in meanings[:1])

    if is_capitalized:
        return 2
    if is_variant:
        return 1
    return 0

def convert_entry(entry):
    """Convert a complete.json entry to viz-data format."""
    levels = entry.get('level', [])
    nl = parse_level(levels, 'new')
    ol = parse_level(levels, 'old')

    # Sort forms
    sorted_forms = sorted(entry['forms'], key=form_sort_key)

    forms = []
    for f in sorted_forms:
        t = f.get('transcriptions', {})
        forms.append({
            't': f.get('traditional', entry['simplified']),
            'p': t.get('pinyin', ''),
            'n': t.get('numeric', ''),
            'b': t.get('bopomofo', ''),
            'm': f.get('meanings', []),
            'c': f.get('classifiers', []),
        })

    result = {
        's': entry['simplified'],
        'nl': nl,
        'ol': ol,
        'f': entry.get('frequency', 0),
        'r': entry.get('radical', ''),
        'forms': forms,
    }
    return result

def build_rels(chars):
    """Build character relationships: single char -> multi-char words containing it."""
    single_chars = {c['s'] for c in chars if len(c['s']) == 1}
    rels = []
    for c in chars:
        if len(c['s']) > 1:
            for ch in set(c['s']):
                if ch in single_chars:
                    rels.append({'from': ch, 'to': c['s']})
    return rels

def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    vocab_dir = os.path.join(script_dir, '..', 'public', 'vocabulary')
    input_path = os.path.join(vocab_dir, 'complete.json')
    output_path = os.path.join(vocab_dir, 'dictionary', 'viz-data.json')

    with open(input_path, 'r') as f:
        data = json.load(f)

    # Convert and deduplicate entries (complete.json has some duplicates)
    char_map = {}
    for e in data:
        s = e['simplified']
        converted = convert_entry(e)
        if s in char_map:
            # Merge: take the best nl/ol (lowest non-None), combine forms
            existing = char_map[s]
            if converted['nl'] is not None:
                if existing['nl'] is None or converted['nl'] < existing['nl']:
                    existing['nl'] = converted['nl']
            if converted['ol'] is not None:
                if existing['ol'] is None or converted['ol'] < existing['ol']:
                    existing['ol'] = converted['ol']
            # Add any new forms (by numeric pinyin)
            existing_numerics = {f['n'] for f in existing['forms']}
            for f in converted['forms']:
                if f['n'] not in existing_numerics:
                    existing['forms'].append(f)
        else:
            char_map[s] = converted

    chars = list(char_map.values())

    # Filter to entries with at least one HSK level, sort by new level then frequency
    chars = [c for c in chars if c['nl'] is not None or c['ol'] is not None]
    chars.sort(key=lambda c: (c['nl'] if c['nl'] is not None else 99, c['f']))

    # Build relationships
    rels = build_rels(chars)

    output = {'chars': chars, 'rels': rels}

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w') as f:
        json.dump(output, f, ensure_ascii=False, separators=(',', ':'))

    print(f'Generated viz-data.json: {len(chars)} entries, {len(rels)} relationships')

if __name__ == '__main__':
    main()
