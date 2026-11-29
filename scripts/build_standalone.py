#!/usr/bin/env python3
"""Bundles modular AI学习站 into a single self-contained HTML file."""
import json, sys
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else BASE / "ai-learning-hub-standalone.html"

inline_data = {
    "i18n_zh": json.loads((BASE / "i18n/zh.json").read_text(encoding="utf-8")),
    "i18n_en": json.loads((BASE / "i18n/en.json").read_text(encoding="utf-8")),
    "catalog": json.loads((BASE / "data/catalog.json").read_text(encoding="utf-8")),
    "resources": json.loads((BASE / "data/resources.json").read_text(encoding="utf-8")),
    "comparisons": json.loads((BASE / "data/comparisons.json").read_text(encoding="utf-8")),
    "glossary": json.loads((BASE / "data/glossary.json").read_text(encoding="utf-8")),
    "articles": {"zh": {}, "en": {}}
}

for lang in ("zh", "en"):
    for md_file in sorted((BASE / "content" / lang).glob("*.md")):
        inline_data["articles"][lang][md_file.stem] = md_file.read_text(encoding="utf-8")

css = (BASE / "styles.css").read_text(encoding="utf-8")
js = (BASE / "app.js").read_text(encoding="utf-8")
js = chr(10).join(line for line in js.splitlines() if "await fetch(" not in line)
js = js.replace("if (!res.ok) throw new Error('Failed to load ' + path);", "throw new Error('Missing inline data: ' + inlineKey);")
js = js.replace("return res.json();", "")
js = js.replace("if (!res.ok) throw new Error('Failed to load article ' + cacheKey);", "")
js = js.replace("const text = await res.text();", "const text = '';")
data_json = json.dumps(inline_data, ensure_ascii=False).replace("</", "<\/")

html = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI学习站 · AI Learning Hub</title>
  <script src="https://cdn.tailwindcss.com/3.4.17"></script>
  <style>
{css}
  </style>
</head>
<body class="min-h-screen flex flex-col">
  <div id="app" class="flex-1 flex flex-col"></div>
  <div id="modal-root"></div>
  <div id="toast-container" class="fixed bottom-5 right-5 z-50 pointer-events-none"></div>
  <script>window.__INLINE_DATA__ = {data_json};</script>
  <script>
{js}
  </script>
</body>
</html>
'''

out_path.parent.mkdir(parents=True, exist_ok=True)
out_path.write_text(html, encoding="utf-8")
print(f"Standalone HTML written to {out_path} ({out_path.stat().st_size:,} bytes)")
