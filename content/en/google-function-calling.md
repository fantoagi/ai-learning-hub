## The Core Idea in One Sentence
Google AI Studio's *Function Calling* guide covers the full spectrum from basic tool declarations to parallel/compositional calls, **Remote MCP**, and real-world **Google Maps Grounding**.

## The Core Interaction Loop
1. **Define Function Declarations**: Specify each function's name, parameters, and purpose.
2. **Call the LLM**: Send the user prompt alongside declarations so the model emits structured arguments when needed.
3. **Execute in Your App**: The model never runs code itself — your application executes the function.
4. **Return & Respond**: Feed tool results back to produce a natural user-facing reply.

## Advanced Highlights
Supports parallel and compositional tool calls, streaming tool calls, thinking models, structured outputs, Remote MCP, and **Grounding with Google Maps** backed by over 250 million places worldwide for accurate geo-aware apps.
