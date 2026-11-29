# AI学习站 (AI Learning Hub)

面向泛人群的国内外一线 AI Lab 官方公开学习资源与中英双语精读聚合站。

**在线访问**：[https://fantoagi.github.io/ai-learning-hub/](https://www.google.com/search?q=https://fantoagi.github.io/ai-learning-hub/)

## 覆盖的 10 家一线 AI Lab

* **海外（4 家）**：OpenAI、Anthropic (Claude)、Google (Gemini / DeepMind)、Meta (Llama)

* **中国（6 家）**：DeepSeek (深度求索)、Alibaba (阿里云 / 通义千问)、ByteDance (火山方舟 / 扣子)、Tencent (腾讯混元)、Kimi (月之暗面)、Zhipu AI (智谱 GLM)

## 核心功能

* **公开资源库（93 项）**：聚合各家官方学院/免费课程、官方教程文档、Cookbook 与开源代码库、场景用例、提示词库与工程博客，支持按类型、地区、Lab 与关键词快速检索直达官网。

* **双语精读（34 篇）**：覆盖 7 大 AI 基础知识模块（LLM 基础与开源、提示词工程、推理与上下文缓存、工具调用与 RAG、多模态理解与生成、智能体与安全治理、评估与微调），提供全量中英双语精读、官方原典直达与核验日期标注。

* **多维视图与纯净阅读体验**：提供 Lab 矩阵、跨 Lab 实践横向对比、16 条通俗 AI 术语词典（支持正文术语静默弹窗释义）、文章目录（TOC）、Markdown 表格/代码块一键复制、深/浅色模式切换与中/英一键切换。

* **自动化校验**：内置 `scripts/validate.py` 与 GitHub Actions 工作流（`.github/workflows/validate.yml`），在推送时校验数据结构与双语完整性，并支持定时巡检官方外链状态。

## 项目结构

```
ai-learning-hub/
├── index.html                   # 静态站点入口（零构建，直接托管 GitHub Pages）
├── styles.css                   # 极简排版与深/浅色主题样式
├── app.js                       # 原生 JS 前端逻辑（双语切换、Hash 路由、多维筛选、Markdown 渲染）
├── i18n/                        # 中/英文界面文案（zh.json / en.json）
├── data/                        # 结构化元数据（resources.json / catalog.json / comparisons.json / glossary.json）
├── content/                     # 全量中英双语精读正文（zh/*.md / en/*.md）
├── scripts/                     # 数据校验（validate.py）与单文件打包（build_standalone.py）
└── .github/workflows/           # GitHub Actions 自动校验与外链巡检工作流

```

## 本地预览与维护

* **本地预览**：`python3 -m http.server 8000`

* **校验数据与双语对齐**：`python3 scripts/validate.py`

* **巡检官方外链可达性**：`python3 scripts/validate.py --check-links`