## The Core Idea in One Sentence
**Agent Skills** package reusable instructions, scripts, and resources into structured folders for procedural work, while **Managed Agents** bundle model, system prompt, tools, MCP servers, and skills into persistent cloud-hosted environments.

## Value & Security Boundaries of Agent Skills
- **Codified procedural knowledge**: Turn repeatable team workflows into modular skills loaded on demand.
- **Security vigilance**: Claude docs explicitly note that because skills can guide tool calls and code execution, untrusted or malicious skills pose real risks — always audit and restrict skills to trusted sources.

## Managed Agents Workflow
Define an agent's model, instructions, tools, MCP servers, and skills once, then reference it by ID across sessions inside a dedicated environment.
