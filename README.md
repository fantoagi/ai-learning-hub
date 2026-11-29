# AI学习站 (AI Learning Hub)

面向泛人群的国内外一线 AI Lab 官方教程双语聚合站。

## 覆盖范围
- **海外（4 家）**：OpenAI、Anthropic、Google (Gemini)、Meta (Llama)
- **中国（6 家）**：DeepSeek、Alibaba (通义千问)、ByteDance (火山方舟)、Tencent (混元)、Kimi、Zhipu AI (智谱 GLM)

## 功能
- 全量中英双语界面与正文精读、官方原典直达与核验日期标注
- 主题路径、快速路线筛选、Lab 矩阵、跨 Lab 实践对比与术语词典
- 文章目录（TOC）、Markdown 表格/引用块/代码块一键复制、正文术语弹窗与深/浅色模式
- GitHub Actions 自动校验（`scripts/validate.py` 与 `--check-links`）

## 本地运行与校验
- 预览：`python3 -m http.server 8000`
- 校验：`python3 scripts/validate.py`（加 `--check-links` 巡检官方外链）
