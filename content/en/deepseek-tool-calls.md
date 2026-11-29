## The Core Idea in One Sentence
DeepSeek API offers OpenAI-compatible **parallel Function Calling** (supporting up to 128 functions per call) alongside straightforward **JSON Output** mode.

## Key Practices
- **Parallel Tool Calls**: When a prompt needs multiple independent lookups, DeepSeek can emit multiple function calls in one turn to reduce latency.
- **Reliable JSON Output**: Enable JSON mode and explicitly include the word `"json"` plus a concrete example schema in your system or user prompt so output stays valid and consistent.
- **Drop-In Compatibility**: Reuse existing OpenAI SDK codebases simply by updating the base URL and API key.
