## The Core Idea in One Sentence
Alibaba Cloud Model Studio offers both **Explicit Cache** and **Implicit Cache** for Qwen models so teams can choose between deterministic cache hits and zero-config convenience.

## Explicit vs. Implicit Cache
| Dimension | Explicit Cache | Implicit Cache |
| :--- | :--- | :--- |
| **Setup** | Manually created for specific content | Automatic by default, cannot be disabled |
| **Determinism** | Guaranteed hits within 5-minute window | Best-effort common prefix detection |
| **Typical Pricing** | ~125% to create; hits as low as **10%** | Cached input typically billed at **20%** |
| **Best Fit** | High-frequency fixed docs needing predictable cost | Zero-effort multi-turn chat & general workloads |

## Core Tip
Regardless of mode, keep static instructions and documents at the beginning of requests and variable user queries at the end.
