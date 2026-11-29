## The Core Idea in One Sentence
**Tool Calling** lets an AI move from "talking" to "doing" (searching the web, querying databases, calling APIs). However, attaching dozens or hundreds of tools at once causes **Tool Definition Bloat** — wasting tokens and making the model more likely to pick the wrong tool.

## Kimi K3's 3-Step Dynamic Tool Loading Pattern
1. **Register only core tools + `search_tools` at the top level**: Start the session with a tiny set of always-needed tools plus a backend `search_tools` lookup, and describe available tool domains in the system prompt.
2. **Force initial discovery when needed**: Set `tool_choice: "required"` on the first turn so the model searches before guessing, then switch back to `tool_choice: "auto"` (changing `tool_choice` does not break prefix caches).
3. **Append discovered tool schemas to the end**: Inject the full declarations of retrieved tools as a new message **appended at the end of `messages`**, never inserted in the middle.

## Why "Append, Never Insert" Matters
- **Stacks Cleanly with Context Caching**: Appending leaves the entire prior conversation prefix untouched, so prefix caching continues to hit while keeping token overhead tiny.
- **Per-Request Control**: Dynamic tool declarations apply per request; keeping them in place across follow-up turns keeps both the tools active and the prefix stable.

## Preventing Repeated Tool-Call Loops
Kimi's troubleshooting guide notes that if a model repeatedly invokes the exact same tool with identical arguments and receives no new information, your application should detect the loop and guide the model via system instructions to stop retrying and synthesize its answer.
