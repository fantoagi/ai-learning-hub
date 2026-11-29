## The Core Idea in One Sentence
Google AI Studio's official prompt design guide emphasizes that **while there is no single "right" prompt, proven design strategies consistently improve Gemini's responses** — especially when paired with early safety and factuality habits.

## Core Strategies for Everyone
- **Clear Instructions + Explicit Context**: Never assume the model knows your unstated background. Specify your goal, audience, and reference material.
- **Few-Shot Examples for Consistency**: Providing 2–3 input/output pairs is one of the fastest ways to lock in consistent classification, extraction, or tone.
- **Iterative Prototyping**: Use multi-turn chat prompts in Google AI Studio to refine behavior step by step before moving a prompt into production.
- **Design for Safety & Factuality Early**: Google's official Safety & Factuality guidance highlights identifying potential LLM risks upfront and instructing models to stay grounded in provided facts.

## Practical Pitfalls to Avoid
1. **Avoid conflicting goals**: Don't ask for "every single nuance" and "under 30 words" in the same breath.
2. **Define a fallback behavior**: Explicitly tell the model: "If the provided text does not contain the answer, say 'Not stated' instead of guessing."
3. **Test edge cases**: Try your prompt on 3–5 varied inputs — including messy or incomplete ones — before relying on it regularly.
