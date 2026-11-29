## 一句话看懂核心
腾讯混元（Tencent Hunyuan）提供了完整的 **OpenAI 兼容接口**，只需替换 `base_url` 与 `api_key`，即可在现有工具链中无缝调用混元对话、图生文、Function Calling 等能力。

## 核心能力与接口生态
- **多轮对话与 System Prompt**：支持通过系统提示设定角色与规则，并可在腾讯云 API Explorer 中在线调试与导出多语言示例。
- **图生文视觉理解**：如 `hunyuan-vision-1.5-instruct` 支持图像输入与图文问答。
- **混元文生图任务**：通过 `SubmitHunyuanImageJob` 提交与查询生图任务，支持自定义风格、分辨率与智能提示词扩写，降低普通用户写长提示词的门槛。
