## The Core Idea in One Sentence
Kimi's *Thinking Models* and *Streaming Output* guides explain how to tune reasoning effort and combine **Preserved Thinking** with **streamed tool calls**.

## Balancing Reasoning Depth & Cost
- Thinking models spend reasoning tokens (`reasoning_content`) to decompose problems and evaluate options before answering, excelling on complex reasoning, coding, and multi-step tool use.
- Flagship models such as Kimi K3.1 Pro let you adjust `reasoning_effort` (`low` / `high` / `max`) to trade off speed, cost, and depth.

## Streaming + Preserved Thinking
When `stream=true`, tool arguments arrive incrementally and must be assembled by index before execution; on tool-call follow-up turns, send back both `tool_calls` and the assembled `reasoning_content` (Preserved Thinking) so reasoning stays coherent.
