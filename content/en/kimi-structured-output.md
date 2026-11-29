## The Core Idea in One Sentence
When apps need rich mixed payloads (e.g., text + product image + link card in one customer-support reply), Kimi provides both **JSON Mode** and strict **Structured Output**.

## Why Prefer Structured Output
- **Strict Schema Adherence**: Enforces exact keys, data types, and nesting defined in your JSON Schema.
- **Simpler Prompts**: Removes lengthy formatting instructions from your prompt text.
- **Reliable Parsing**: Outputs parse cleanly into typed objects with zero brittle regex fixes.

## Troubleshooting Truncated JSON
If a JSON response comes back incomplete, inspect `finish_reason`: when it equals `length`, your `max_tokens` limit is too small for the expected JSON payload — raise `max_tokens` to fix it.
