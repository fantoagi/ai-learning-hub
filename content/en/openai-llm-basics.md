## The Core Idea in One Sentence
A Large Language Model (LLM) is a general-purpose text engine that **predicts and generates the most helpful continuation** from your input. What you send is called a **Prompt**, and the model uses it to answer questions, summarize, translate, or structure information.

## Key Concepts Explained Simply
- **Separating Instructions from Input**: Modern text generation interfaces separate top-level instructions (who the AI should act as and what rules to follow) from the specific user input for that turn, keeping rules clear even when inputs are long.
- **Why Answers Can Vary Slightly**: Generation involves controlled randomness, which helps creative writing. When you need consistent business summaries or classifications, clear instructions and lower randomness produce steadier results.
- **More Than Chat**: OpenAI's official text generation guide highlights everyday uses far beyond conversation — including extraction, rewriting, translation, and coding assistance.

## Key Official Practices from OpenAI
1. **Start with the latest capable model**: Newer models generally follow instructions more reliably and handle nuance better.
2. **Structure your request clearly**: Separating background context, task goals, and formatting rules works far better than one dense paragraph.
3. **Iterate from a simple baseline**: Test a plain, direct request first, then tighten constraints or add examples based on what actually needs improvement.

## Quick Before & After
- **Vague**: "Write an event announcement."
- **Clear**: "You are a community coordinator. Write a friendly under-100-word announcement for Saturday's book club using the details below, including time, venue, and how to RSVP."
