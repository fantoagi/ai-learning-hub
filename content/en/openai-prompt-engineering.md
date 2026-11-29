## The Core Idea in One Sentence
**Prompt Engineering** is not about secret magic phrases — it is about briefing an AI the same way you brief a capable new teammate: **clear, specific, and unambiguous**.

## 5 High-Impact Rules from OpenAI's Official Guides
1. **Put instructions at the beginning**: State what you want first, then use clear delimiters (such as `###` or `"""`) to separate instructions from the text being processed.
2. **Be specific about outcomes**: Define the audience, length, tone, and structure rather than saying "make it professional."
3. **Show examples instead of lecturing**: One or two concrete "Input -> Ideal Output" examples align the model faster than paragraphs of abstract rules.
4. **Say what to do, not just what to avoid**: Positive formatting directions ("Summarize in 3 short bullets") are followed more reliably than negative bans.
5. **Keep reusable instructions clean at the front**: OpenAI's latest model guidance also notes that organizing reusable top-level instructions makes them eligible for **Prompt Caching**, cutting latency and cost.

## A Reusable Everyday Prompt Pattern
- **Role & Goal**: "You are a science communicator writing for beginners."
- **Clear Constraints**: "Summarize the article below in 3 bullets under 25 words each, explaining any technical terms in plain English."
- **Delimiter + Source**: Wrap the source article inside `###` markers.
