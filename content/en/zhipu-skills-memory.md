## The Core Idea in One Sentence
Repeating the same formatting rules and project background to AI every day wastes time and causes inconsistent results. Zhipu AI's official agent engineering guides highlight two habits: **package recurring workflows into Skills, and organize persistent rules into a layered memory hierarchy.**

## When Should a Prompt Become a Skill?
Zhipu's documentation offers a crisp rule of thumb: **if a prompt or workflow is used repeatedly, codify it as a reusable Skill (structured task template).** That shifts AI usage from ad-hoc chatting to predictable, repeatable execution.

## Instructional Memory vs. Learned Memory
- **Instructional Memory**: Rules explicitly written by humans telling the agent how to operate (style guides, conventions, safety boundaries).
- **Learned Memory**: Preferences, corrections, and recurring lessons the agent accumulates over time during real collaboration.

## The 5-Layer Memory Hierarchy to Prevent Context Pollution
Zhipu recommends keeping temporary instructions in chat, putting lasting rules into concise config files (e.g., under ~200 lines for the main memory file), and separating five scopes:
1. **Organization-Level**: Non-negotiable company-wide security, compliance, and quality baselines.
2. **Project-Level**: Shared architecture, directory conventions, and team workflows stored in version control.
3. **User-Level**: Personal cross-project style and workflow preferences.
4. **Local-Level**: Machine-specific or temporary settings that should not be shared in Git.
5. **Subagent/Role-Level**: Isolated memory per specialist role (testing, review, docs) so contexts never pollute each other.
