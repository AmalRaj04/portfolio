#!/bin/sh
# Subsets Caveat (the margin-note hand) to basic Latin without its contextual alternates:
# 49 KB → 17 KB. Needs fonttools with brotli: pip install fonttools brotli
set -e
python3 -m fontTools.subset node_modules/@fontsource/caveat/files/caveat-latin-400-normal.woff2 \
  --unicodes="U+0020-007E,U+2018-201D,U+2013-2014,U+2026" \
  --layout-features='kern' --no-hinting --desubroutinize \
  --flavor=woff2 --output-file=public/fonts/caveat-latin-400-normal.woff2
