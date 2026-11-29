## The Core Idea in One Sentence
Anthropic's *Building Effective AI Agents* and *Effective Context Engineering* share a refreshingly practical lesson: **start with the simplest workflow that works, and treat context curation — not just prompt phrasing — as the real lever for reliable agents.**

## Workflows vs. Autonomous Agents
- **Workflows**: Predefined, predictable sequences orchestrated in code (e.g., classify -> route -> verify). They are cheaper, steadier, and easier to debug.
- **Autonomous Agents**: Systems where the LLM dynamically chooses tools, inspects outputs, and loops until done — best reserved for open-ended tasks whose steps cannot be hardcoded in advance.
- **Practical Rule**: Begin with well-structured prompts and simple composable workflows; add open-ended agent autonomy only when simpler patterns fall short.

## From Prompt Engineering to Context Engineering
- **What Is Context Engineering?** In a single turn, you polish one prompt. In a multi-step agent, system rules, tool definitions, history, retrieved docs, and tool outputs all compete for a finite context window. Context engineering means **curating high-signal information at every step** while trimming noise.
- **Prompt-Engineer Your Tools**: Anthropic stresses giving tool names, descriptions, and return formats the same care as your main prompt — clean tool interfaces dramatically improve agent reliability.
