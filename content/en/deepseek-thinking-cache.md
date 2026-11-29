## The Core Idea in One Sentence
DeepSeek's official documentation showcases two foundational capabilities of modern LLMs: **Thinking Mode** (letting the model reason step by step before answering) and **Context Caching on Disk** (automatically reusing repeated input prefixes).

## How Thinking Mode Works
- **Explicit Chain-of-Thought**: In thinking mode, the model outputs its reasoning inside a dedicated `reasoning_content` field alongside the final `content` answer.
- **Multi-Turn Chat vs. Tool Calls (Crucial Difference)**:
  - **Plain multi-turn chat (no tools)**: You do **not** need to pass previous `reasoning_content` back on subsequent turns (even if sent, it is ignored), keeping conversation history lean.
  - **Requests carrying `tools`**: A model may perform multiple turns of reasoning and tool calls before its final answer. DeepSeek's docs strictly note that when `tools` is present, **all previous `reasoning_content` must be passed back** or the API will return a 400 error.

## Context Caching on Disk
- **Enabled by Default**: DeepSeek enables disk-based prefix caching for all users automatically with zero code changes. When a new request matches a persisted prefix unit, it scores a "cache hit."
- **Best-Fit Workloads**: Multi-round conversations, repeated Q&A over long documents (like financial reports), and stable system instructions.
- **Verifying Cache Hits**: Check `prompt_cache_hit_tokens` and `prompt_cache_miss_tokens` in the response `usage` block to measure savings directly.
- **Output Randomness Unchanged**: Caching only reuses input prefix computation; final generation still runs normally and respects parameters like `temperature`.
