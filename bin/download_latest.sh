#!/bin/bash
cd "$(dirname "$0")/../public/vocabulary"
curl -o complete.json https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/complete.json
python3 ../../bin/generate_parquet.py
