## The Core Idea in One Sentence
Alibaba Cloud Model Studio's *Structured Output* guide contrasts **JSON Object** and **JSON Schema** modes and extends structured extraction to **images and video**.

## JSON Object vs. JSON Schema
- **JSON Object mode**: Guarantees valid JSON syntax but not fixed field names or types; requires including the word `JSON` in the prompt.
- **JSON Schema mode**: Enforces exact keys, types, and required fields for reliable automation.

## Multimodal Structured Extraction
Qwen multimodal models can extract structured fields directly from visual inputs — such as receipt totals, object locations in images, or timestamped events in video clips.
