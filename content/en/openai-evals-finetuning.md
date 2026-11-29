## The Core Idea in One Sentence
Because LLM outputs are non-deterministic and shift across model updates, OpenAI's *Model Optimization* guide centers on a disciplined loop: **measure with Evals first, optimize prompts, then fine-tune only where needed.**

## The Optimization Cycle
1. **Evals**: Build representative test cases and automated graders to measure real accuracy instead of eyeballing a few manual prompts.
2. **Prompt Optimization**: Use eval failures to refine instructions and examples systematically.
3. **Fine-Tuning**: When prompting hits a ceiling on domain style, latency, or specialized visual tasks, apply Supervised Fine-Tuning (SFT), vision fine-tuning, or Direct Preference Optimization (DPO).
