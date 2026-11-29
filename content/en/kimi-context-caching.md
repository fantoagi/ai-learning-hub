## The Core Idea in One Sentence
In document Q&A, coding assistants, and multi-turn chat, resending the same massive system prompts and files every turn is slow and expensive. Kimi's **Context Caching** reuses repeated request prefixes — cutting hit pricing to as low as **1/10th** of cache-miss pricing on Kimi K3.

## How Prefix Matching Works (Plain English)
Think of prefix caching like matching a text from the very first character:
- **Any change breaks the cache after that point**: If you edit one word or insert a live timestamp near the top, everything after it misses the cache.
- **The Golden Layout — Static First, Dynamic Last**:
  1. **Front**: Stable system prompt, tool definitions, reference documents, or codebase.
  2. **Back**: Per-turn user questions, fresh tool outputs, and changing task state.
  3. **Keep prefixes byte-identical**: Never inject changing timestamps or random IDs into static prefixes.

## Choosing Between 5m and 1h TTL Tiers
Kimi offers two Time-To-Live tiers (`5m` and `1h`). Active hits automatically renew the entry within its locked TTL, and idle entries expire automatically:
- **5m Tier**: Ideal for rapid back-and-forth sessions or burst batch jobs.
- **1h Tier**: Great for periodic workflows or longer reading sessions — per official pricing, just 2 cache hits cover the extra write cost of the 1h tier.
- **Org-Level Isolation**: Caches are shared within the same organization and strictly isolated across different organizations.

## Pairing with Kimi's Prompt Best Practices
For very long documents, Kimi's official prompt guide also recommends chunk-by-chunk summarization and recursive synthesis, grounded explicitly in reference text.
