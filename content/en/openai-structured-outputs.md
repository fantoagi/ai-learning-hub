## The Core Idea in One Sentence
**Structured Outputs** constrains non-refusal model responses to follow a predefined **JSON Schema** strictly, guaranteeing exact field names, data types, and required keys without fragile post-processing.

## Why It Beats Informal JSON Prompts
- **Informal prompts**: Even when told "reply in JSON," models can still add conversational preambles, drop optional keys, or mismatch types.
- **Schema-enforced generation**: OpenAI's guide highlights pairing Structured Outputs with the Responses API for dependable extraction, classification, and automated decision pipelines.

## Top Use Cases
1. **Data Extraction**: Pull names, dates, totals, and line items cleanly from emails or invoices.
2. **Consistent Classification**: Map open-ended feedback strictly into fixed enum labels.
3. **UI & Workflow Payloads**: Emit ready-to-render objects for downstream software.
