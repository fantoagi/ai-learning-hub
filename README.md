# AI学习站 (AI Learning Hub)

面向泛人群的 AI 基础知识双语学习站，精选国内外 10 家一线 AI Lab 的官方教程与工程实践，提供全量中英双语精读、场景化快速路线、可复制的 Prompt 实战对比、随堂自测、正文术语弹窗与暗色模式。

## 核心能力
- **10 家一线 AI Lab 全覆盖**：海外 4 家（OpenAI、Anthropic、Google、Meta）+ 中国 6 家（DeepSeek、阿里云通义、字节火山方舟、腾讯混元、Kimi、智谱 GLM）。
- **学完即用交互**：3 条按目标定制的精选路线、每篇配备 Bad vs Good 一键复制 Prompt 对比卡与 2 道随堂自测题。
- **现代阅读体验**：支持中/英一键切换、深/浅色主题、文章目录（TOC）、Markdown 表格/引用块/代码块一键复制，以及正文术语自动高亮弹窗释义。
- **自动化防腐蚀**：内置 `scripts/validate.py` 与 `.github/workflows/validate.yml`，支持 Push 校验结构完整性及每周定时巡检官方外链。

## 本地预览与校验
- 本地预览：`python3 -m http.server 8000`
- 校验数据与双语完整性：`python3 scripts/validate.py`
- 额外检测官方外链：`python3 scripts/validate.py --check-links`
