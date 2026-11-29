# AI学习站 (AI Learning Hub)

面向泛人群的 AI 基础知识双语学习站，精选国内外 10 家一线 AI Lab 的官方教程与工程实践，提供全量中英双语精读、跨厂商横向对比、通俗术语词典与学习进度追踪。

## 覆盖的一线 AI Lab（10 家）
- **海外（4 家）**：OpenAI、Anthropic、Google (Gemini)、Meta (Llama)
- **中国（6 家）**：DeepSeek (深度求索)、Alibaba (阿里云 / 通义千问)、ByteDance (字节跳动 / 火山方舟)、Tencent (腾讯混元)、Kimi (月之暗面)、Zhipu AI (智谱 GLM)

## 目录结构
```text
ai-learning-hub/
├── index.html                 # 静态站点入口（零构建，可直接托管 GitHub Pages）
├── styles.css                 # 自定义排版与视觉样式
├── app.js                     # 纯原生 JS 应用逻辑（双语切换、Hash 路由、搜索筛选、进度存储）
├── i18n/
│   ├── zh.json                # 中文界面文案
│   └── en.json                # 英文界面文案
├── data/
│   ├── catalog.json           # 6 大知识模块、10 家 Lab、13 篇精读元数据与官方原文链接
│   ├── comparisons.json       # 4 组跨 Lab 官方实践横向对比
│   └── glossary.json          # 16 条通俗 AI 双语术语与生活类比
├── content/
│   ├── zh/*.md                # 全量中文精读 Markdown
│   └── en/*.md                # 全量英文精读 Markdown
└── scripts/
    ├── validate.py            # 数据完整性与中英双语对齐校验脚本
    └── build_standalone.py    # 打包单文件自包含 HTML 的辅助脚本
```

## 本地预览与持续维护
1. **本地预览**：在仓库根目录运行 `python3 -m http.server 8000`，浏览器打开 `http://localhost:8000`。
2. **新增一篇双语精读**：
   - 在 `content/zh/<id>.md` 与 `content/en/<id>.md` 新增精读文件。
   - 在 `data/catalog.json` 的 `guides` 数组中登记元数据与官方原文链接。
   - 运行 `python3 scripts/validate.py` 确认全部通过。
3. **部署到 GitHub Pages**：直接推送本仓库并在 GitHub 仓库 Settings → Pages 中选择 `main` 分支根目录即可上线。
